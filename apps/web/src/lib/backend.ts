import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import {
  getAvatarInitial,
  loadGuestIdentity,
  saveGuestIdentity,
} from './identity';
import type { GuestIdentity } from './identity';

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  `${window.location.protocol}//${window.location.hostname}:3000`;

const TOKEN_STORAGE_KEY = 'reelunion.guest.token';
export const IDENTITY_UPDATED_EVENT = 'reelunion:identity-updated';

export interface BackendGuestUser {
  userId: string;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface BackendSession {
  token: string;
  user: BackendGuestUser;
}

export class BackendApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = 'BackendApiError';
    this.code = code;
    this.status = status;
  }
}

let cachedSession: BackendSession | null = null;
let sessionPromise: Promise<BackendSession> | null = null;
let socket: Socket | null = null;
let socketToken: string | null = null;
let activeRoomCode: string | null = null;

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // 忽略本地存储失败，仅保留内存会话
  }
}

function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // 忽略
  }
}

/** 把后端游客身份同步到前端 localStorage，并通知 React 身份状态更新 */
function syncLocalIdentity(user: BackendGuestUser): GuestIdentity {
  const existing = loadGuestIdentity();
  const next: GuestIdentity = {
    userId: user.userId,
    userType: 'guest',
    nickname: user.nickname,
    avatar: {
      type: 'initial',
      text: user.avatar || getAvatarInitial(user.nickname),
    },
    createdAt: existing?.createdAt ?? new Date(user.createdAt).toISOString(),
  };
  const changed =
    !existing ||
    existing.userId !== next.userId ||
    existing.nickname !== next.nickname ||
    existing.avatar.text !== next.avatar.text;
  if (changed) {
    saveGuestIdentity(next);
    window.dispatchEvent(
      new CustomEvent<GuestIdentity>(IDENTITY_UPDATED_EVENT, { detail: next }),
    );
  }
  return next;
}

async function rawRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  token?: string,
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new BackendApiError('NETWORK_ERROR', 0, 'Network request failed');
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorBody = (data as { error?: { code?: string; message?: string } } | null)?.error;
    throw new BackendApiError(
      errorBody?.code ?? 'REQUEST_FAILED',
      response.status,
      errorBody?.message ?? `Request failed with status ${response.status}`,
    );
  }
  return data as T;
}

function resetBackendSession(): void {
  cachedSession = null;
  sessionPromise = null;
  clearStoredToken();
  disconnectRoomSocket();
}

/** 确保当前浏览器已拥有后端游客会话 Token；服务端重启导致 Token 失效时自动重建 */
export async function ensureBackendSession(): Promise<BackendSession> {
  const storedToken = getStoredToken();
  if (cachedSession && cachedSession.token === storedToken) {
    return cachedSession;
  }
  if (sessionPromise) return sessionPromise;

  sessionPromise = (async () => {
    const local = loadGuestIdentity();
    if (storedToken) {
      try {
        const data = await rawRequest<{ user: BackendGuestUser }>(
          'GET',
          '/api/users/me',
          storedToken,
        );
        const session: BackendSession = { token: storedToken, user: data.user };
        cachedSession = session;
        syncLocalIdentity(data.user);
        return session;
      } catch (error) {
        if (!(error instanceof BackendApiError) || error.status !== 401) {
          throw error;
        }
        clearStoredToken();
      }
    }

    const body: { nickname?: string; avatar?: string } = {};
    if (local?.nickname) body.nickname = local.nickname;
    if (local?.avatar.text) body.avatar = local.avatar.text;
    const data = await rawRequest<BackendSession>('POST', '/api/users/guest', undefined, body);
    storeToken(data.token);
    cachedSession = data;
    syncLocalIdentity(data.user);
    return data;
  })();

  try {
    return await sessionPromise;
  } finally {
    sessionPromise = null;
  }
}

/** 带自动鉴权与 401 重建会话的 REST 请求 */
export async function backendRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  let session = await ensureBackendSession();
  try {
    return await rawRequest<T>(method, path, session.token, body);
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) {
      resetBackendSession();
      session = await ensureBackendSession();
      return rawRequest<T>(method, path, session.token, body);
    }
    throw error;
  }
}

/** 修改昵称/头像后同步到后端；本地已先更新，因此后端暂时不可用时静默忽略 */
export async function updateBackendProfile(patch: {
  nickname?: string;
  avatar?: string;
}): Promise<void> {
  try {
    const session = await ensureBackendSession();
    const data = await backendRequest<{ user: BackendGuestUser }>(
      'PATCH',
      '/api/users/me',
      patch,
    );
    cachedSession = { ...session, user: data.user };
    syncLocalIdentity(data.user);
  } catch {
    // 保留本地身份，等待下次连接时再同步
  }
}

function createSocketForSession(session: BackendSession): Socket {
  if (socket && socketToken !== session.token) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    socketToken = null;
  }
  if (!socket) {
    socketToken = session.token;
    const nextSocket = io(API_BASE_URL, {
      auth: { token: session.token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      timeout: 5000,
    });
    nextSocket.on('connect', () => {
      if (activeRoomCode) {
        nextSocket.emit('room:rejoin', { roomCode: activeRoomCode });
      }
    });
    socket = nextSocket;
  } else {
    socket.auth = { token: session.token };
  }
  return socket;
}

function waitForConnect(target: Socket): Promise<void> {
  if (target.connected) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('SOCKET_CONNECT_TIMEOUT'));
    }, 5000);
    const onConnect = () => {
      cleanup();
      resolve();
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      target.off('connect', onConnect);
      target.off('connect_error', onError);
    };
    target.once('connect', onConnect);
    target.once('connect_error', onError);
    if (target.connected) {
      cleanup();
      resolve();
    }
  });
}

async function connectRoomSocketInternal(roomCode: string): Promise<Socket> {
  activeRoomCode = roomCode;
  const session = await ensureBackendSession();
  const target = createSocketForSession(session);
  const wasConnected = target.connected;
  if (!wasConnected) {
    await waitForConnect(target);
    return target;
  }
  target.emit('room:rejoin', { roomCode });
  return target;
}

/** 建立房间实时连接并发送 room:rejoin；若服务端重启导致 Token 失效则自动重建游客会话重试一次 */
export async function connectRoomSocket(roomCode: string): Promise<Socket> {
  try {
    return await connectRoomSocketInternal(roomCode);
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      resetBackendSession();
      return connectRoomSocketInternal(roomCode);
    }
    throw error;
  }
}

/** 已连接时复用当前房间 Socket，避免每次聊天/播放操作都重复 rejoin */
export async function ensureConnectedRoomSocket(roomCode: string): Promise<Socket> {
  if (socket && socket.connected) {
    if (activeRoomCode !== roomCode) {
      activeRoomCode = roomCode;
      socket.emit('room:rejoin', { roomCode });
    }
    return socket;
  }
  return connectRoomSocket(roomCode);
}

export function disconnectRoomSocket(): void {
  activeRoomCode = null;
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  socketToken = null;
}

export function emitWithAck<T>(
  target: Socket,
  event: string,
  payload: unknown,
  timeoutMs = 4000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('SOCKET_ACK_TIMEOUT'));
    }, timeoutMs);
    target.emit(event, payload, (response: T) => {
      window.clearTimeout(timer);
      resolve(response);
    });
  });
}
