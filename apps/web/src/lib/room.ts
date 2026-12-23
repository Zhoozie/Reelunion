import i18n from '../i18n';
import {
  BackendApiError,
  backendRequest,
  connectRoomSocket,
  disconnectRoomSocket,
  emitWithAck,
  ensureConnectedRoomSocket,
} from './backend';

/**
 * 房间数据层：类型、校验与后端 API / Socket.IO 适配。
 * 页面组件继续使用前端领域模型（RoomSummary / RoomVideo / ChatMessage），
 * 内部负责调用 Reelunion Backend 并把服务端数据结构转换为前端结构。
 */

export type RoomStatus = 'waiting' | 'watching' | 'closed';
export type RoomRole = 'host' | 'member';
export type MemberStatus = 'online' | 'offline';
export type PlaybackStatus = 'playing' | 'paused';

export interface RoomMember {
  userId: string;
  nickname: string;
  avatar: string;
  role: RoomRole;
  status: MemberStatus;
  joinedAt: string;
}

export interface RoomVideo {
  url: string;
  title: string;
  source: string;
  /** 视频总时长（秒），0 表示未知 */
  duration: number;
  /** 是否为内置演示视频（无需真实视频源即可体验同步播放） */
  isDemo: boolean;
  addedBy: string;
  addedAt: string;
}

export interface PlaybackState {
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  updatedAt: string;
  updatedBy: string;
}

export type ChatMessageType = 'text' | 'emoji' | 'system';
export type ChatMessageStatus = 'sending' | 'sent' | 'failed';
export type ChatSystemEventType =
  | 'memberJoined'
  | 'memberLeft'
  | 'hostChanged'
  | 'videoChanged'
  | 'playbackSynced';

export interface ChatMessageMetadata {
  eventType?: ChatSystemEventType;
  eventData?: Record<string, string | number>;
}

export interface ChatMessage {
  id: string;
  clientMessageId?: string;
  userId: string;
  nickname: string;
  avatar: string;
  text: string;
  sentAt: string;
  type?: ChatMessageType;
  status?: ChatMessageStatus;
  metadata?: ChatMessageMetadata;
}

export interface RoomSummary {
  roomId: string;
  roomCode: string;
  roomName: string;
  hostId: string;
  maxMembers: number;
  isPrivate: boolean;
  status: RoomStatus;
  members: RoomMember[];
  inviteUrl: string;
  createdAt: string;
  /** 所有成员离开的时间；房间有人时始终为 null */
  emptySince: string | null;
  /** 当前正在播放的视频；未添加视频时为 null */
  video: RoomVideo | null;
  /** 房间视频列表（按添加顺序），当前视频始终是列表中的一项 */
  videos: RoomVideo[];
  playback: PlaybackState;
  messages: ChatMessage[];
}

export interface RoomGuest {
  userId: string;
  nickname: string;
  avatarText: string;
}

export interface CreateRoomInput {
  roomName: string;
  maxMembers: number;
  isPrivate: boolean;
  host: RoomGuest;
}

export interface JoinRoomInput {
  roomCode: string;
  guest: RoomGuest;
}

export interface JoinRoomResult {
  room: RoomSummary;
  alreadyMember: boolean;
}

/** add：将新视频追加到房间视频列表；replace：替换当前视频在列表中的位置 */
export type AddVideoMode = 'add' | 'replace';

export interface AddRoomVideoInput {
  roomCode: string;
  userId: string;
  url: string;
  mode: AddVideoMode;
  /** replace 模式下要替换的列表下标；缺省时替换当前视频 */
  targetIndex?: number;
}

export interface SelectRoomVideoInput {
  roomCode: string;
  userId: string;
  index: number;
}

export interface RemoveRoomVideoInput {
  roomCode: string;
  userId: string;
  index: number;
}

export interface UpdatePlaybackInput {
  roomCode: string;
  userId: string;
  status: PlaybackStatus;
  currentTime: number;
  duration?: number;
}

export interface SendMessageInput {
  roomCode: string;
  guest: RoomGuest;
  text: string;
  /** 客户端消息 ID，用于发送失败重试时的幂等去重 */
  clientMessageId?: string;
}

export interface LeaveRoomInput {
  roomCode: string;
  userId: string;
}

export interface LeaveRoomResult {
  closed: boolean;
  /** 所有成员离开后房间进入 Inactive（等待清理，过期前可重新加入） */
  inactive?: boolean;
  /** 房主退出且仍有成员时，新的房主信息 */
  newHostId?: string;
  newHostNickname?: string;
}

export interface CloseRoomInput {
  roomCode: string;
  userId: string;
}

export type RoomErrorCode =
  | 'INVALID_CODE'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_CLOSED'
  | 'ROOM_FULL'
  | 'FORBIDDEN'
  | 'INVALID_VIDEO'
  | 'INVALID_MESSAGE'
  | 'NETWORK_ERROR';

export type RoomCloseReason = 'host-closed' | 'empty-timeout' | 'max-lifetime';

export interface RoomAuditLogEntry {
  roomCode: string;
  createdAt: string;
  closedAt: string;
  reason: RoomCloseReason;
  hostId: string;
  lastMemberCount: number;
}

export class RoomError extends Error {
  readonly code: RoomErrorCode;

  constructor(code: RoomErrorCode, message: string) {
    super(message);
    this.name = 'RoomError';
    this.code = code;
  }
}

export const ROOM_CODE_LENGTH = 5;
export const ROOM_NAME_MAX_LENGTH = 30;
export const DEFAULT_ROOM_NAME = 'My Movie Night';
export const FALLBACK_ROOM_NAME = 'Reelunion Room';
export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 5;
export const MEMBER_OPTIONS = [2, 3, 4, 5] as const;
export const DEFAULT_MAX_MEMBERS = MAX_MEMBERS;
export const CHAT_MESSAGE_MAX_LENGTH = 500;

export const EMPTY_ROOM_TTL_MS = 30 * 60 * 1000;
export const ROOM_MAX_LIFETIME_MS = 24 * 60 * 60 * 1000;

export const DEMO_VIDEO_URL = 'demo://frozen';
export const DEMO_VIDEO_META = {
  url: DEMO_VIDEO_URL,
  title: 'Frozen',
  source: 'Disney · Animation',
  duration: 6137,
} as const;

const ROOM_CODE_PATTERN = /^[A-Z0-9]{5}$/;

export function normalizeRoomName(raw: string): string {
  const visible = Array.from(raw)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code > 0x1f && code !== 0x7f;
    })
    .join('');
  return visible.replace(/\s+/g, ' ').trim();
}

export function validateRoomName(raw: string): string | null {
  const length = Array.from(normalizeRoomName(raw)).length;
  if (length > ROOM_NAME_MAX_LENGTH) {
    return 'validation.roomNameTooLong';
  }
  return null;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, ROOM_CODE_LENGTH);
}

export function validateRoomCode(code: string): string | null {
  if (!code) return 'validation.roomCodeRequired';
  if (!ROOM_CODE_PATTERN.test(code)) return 'validation.roomCodeInvalid';
  return null;
}

export function extractRoomCodeFromInviteLink(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  const directCode = normalizeRoomCode(value);
  if (value.length <= ROOM_CODE_LENGTH && ROOM_CODE_PATTERN.test(directCode)) {
    return directCode;
  }

  const match = /\/room\/([a-zA-Z0-9]{5})(?:[/?#]|$)/.exec(value);
  if (!match) return null;

  const code = normalizeRoomCode(match[1]);
  return ROOM_CODE_PATTERN.test(code) ? code : null;
}

/** 校验视频地址：V0.1 支持 http(s) 的 .mp4 / .webm 视频直链；错误返回 i18n key */
export function validateVideoUrl(raw: string): { url: string } | { error: string } {
  const value = raw.trim();
  if (!value) return { error: 'validation.videoUrlRequired' };

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { error: 'validation.videoUrlUnsupported' };
  }

  if (!/^https?:$/.test(parsed.protocol) || !/\.(mp4|webm)$/i.test(parsed.pathname)) {
    return { error: 'validation.videoUrlUnsupported' };
  }
  return { url: value };
}

/** 根据视频地址后缀返回展示用格式名称 */
export function getVideoFormat(url: string): 'MP4' | 'WebM' {
  return /\.webm(\?|#|$)/i.test(url.trim()) ? 'WebM' : 'MP4';
}

export function deriveVideoTitle(url: string): string {
  try {
    const parsed = new URL(url);
    const file = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    const name = decodeURIComponent(file)
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (!name) return i18n.t('room.info.untitledVideo');
    return name.replace(/\b\w/g, (char) => char.toUpperCase());
  } catch {
    return i18n.t('room.info.untitledVideo');
  }
}

// ---------------------------------------------------------------------------
// Backend 数据结构与映射
// ---------------------------------------------------------------------------

interface BackendMember {
  userId: string;
  nickname: string;
  avatar: string;
  role: RoomRole;
  status: 'online' | 'connecting' | 'disconnected';
  joinedAt: number;
  lastSeenAt: number;
}

interface BackendPlaylistItem {
  id: string;
  roomId: string;
  title: string;
  sourceUrl: string;
  sourceType: 'mp4' | 'webm' | 'hls' | 'embed';
  addedBy: string;
  order: number;
  status: 'waiting' | 'playing' | 'played' | 'error';
  addedAt: number;
  duration?: number;
}

interface BackendPlaybackState {
  sourceId: string | null;
  status: 'empty' | 'loading' | 'ready' | 'playing' | 'paused' | 'error';
  currentTime: number;
  duration: number;
  playbackRate: number;
  updatedAt: number;
  updatedBy: string | null;
  version: number;
}

interface BackendChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  type: ChatMessageType;
  content: string;
  createdAt: number;
  sequence: number;
  clientMessageId?: string;
  metadata?: ChatMessageMetadata;
}

interface BackendRoom {
  roomId: string;
  roomCode: string;
  roomName: string;
  hostId: string;
  status: RoomStatus;
  maxMembers: number;
  isPrivate: boolean;
  members: BackendMember[];
  playlist: BackendPlaylistItem[];
  playback: BackendPlaybackState;
  messages: BackendChatMessage[];
  createdAt: number;
  updatedAt: number;
  emptySince: number | null;
}

interface BackendPlaylistSnapshot {
  playlist: BackendPlaylistItem[];
  currentItem: BackendPlaylistItem | null;
  playback: BackendPlaybackState;
}

interface BackendSocketAck {
  ok: boolean;
  error?: { code?: string; message?: string };
}

function mapBackendVideo(item: BackendPlaylistItem): RoomVideo {
  const isDemo = item.sourceUrl === DEMO_VIDEO_URL;
  const sourceLabel = isDemo
    ? DEMO_VIDEO_META.source
    : `${getVideoFormat(item.sourceUrl)} · Direct Link`;
  return {
    url: item.sourceUrl,
    title: item.title,
    source: sourceLabel,
    duration: item.duration ?? 0,
    isDemo,
    addedBy: item.addedBy,
    addedAt: new Date(item.addedAt).toISOString(),
  };
}

function mapBackendMessage(message: BackendChatMessage): ChatMessage {
  return {
    id: message.id,
    clientMessageId: message.clientMessageId,
    userId: message.senderId,
    nickname: message.senderName,
    avatar:
      message.senderAvatar ||
      (message.senderName ? Array.from(message.senderName)[0] : 'R'),
    text: message.content,
    sentAt: new Date(message.createdAt).toISOString(),
    type: message.type,
    status: 'sent',
    metadata: message.metadata,
  };
}

/** 后端房间快照 → 前端 RoomSummary */
export function mapBackendRoom(room: BackendRoom): RoomSummary {
  const sortedPlaylist = [...room.playlist].sort((a, b) => a.order - b.order);
  const videos = sortedPlaylist.map(mapBackendVideo);
  const currentItem = room.playback.sourceId
    ? sortedPlaylist.find((item) => item.id === room.playback.sourceId) ?? null
    : null;
  const video = currentItem ? mapBackendVideo(currentItem) : null;
  const playbackStatus: PlaybackStatus =
    room.playback.status === 'playing' ? 'playing' : 'paused';
  return {
    roomId: room.roomId,
    roomCode: room.roomCode,
    roomName: room.roomName,
    hostId: room.hostId,
    maxMembers: room.maxMembers,
    isPrivate: room.isPrivate,
    status: room.status,
    members: room.members
      .slice()
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((member) => ({
        userId: member.userId,
        nickname: member.nickname,
        avatar: member.avatar,
        role: member.role,
        status: member.status === 'online' ? 'online' : 'offline',
        joinedAt: new Date(member.joinedAt).toISOString(),
      })),
    inviteUrl: `${window.location.origin}/room/${room.roomCode}`,
    createdAt: new Date(room.createdAt).toISOString(),
    emptySince: room.emptySince ? new Date(room.emptySince).toISOString() : null,
    video,
    videos,
    playback: {
      status: playbackStatus,
      currentTime: room.playback.currentTime,
      duration: room.playback.duration,
      updatedAt: new Date(room.playback.updatedAt).toISOString(),
      updatedBy: room.playback.updatedBy ?? '',
    },
    messages: room.messages.map(mapBackendMessage),
  };
}

// ---------------------------------------------------------------------------
// 错误映射
// ---------------------------------------------------------------------------

function mapErrorCode(code: string | undefined): RoomError {
  switch (code) {
    case 'ROOM_NOT_FOUND':
      return new RoomError('ROOM_NOT_FOUND', 'room.errors.ROOM_NOT_FOUND');
    case 'ROOM_CLOSED':
      return new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
    case 'ROOM_FULL':
      return new RoomError('ROOM_FULL', 'room.errors.ROOM_FULL');
    case 'FORBIDDEN':
    case 'NOT_A_MEMBER':
    case 'UNAUTHORIZED':
      return new RoomError('FORBIDDEN', 'room.errors.FORBIDDEN');
    case 'SOURCE_INVALID':
      return new RoomError('INVALID_VIDEO', 'validation.videoUrlUnsupported');
    case 'PLAYLIST_ITEM_NOT_FOUND':
    case 'PLAYLIST_LIMIT_REACHED':
    case 'PLAYLIST_ORDER_INVALID':
    case 'NO_PLAYLIST_ITEM':
      return new RoomError('INVALID_VIDEO', 'room.errors.INVALID_VIDEO');
    case 'MESSAGE_INVALID':
      return new RoomError('INVALID_MESSAGE', 'validation.messageEmpty');
    case 'MESSAGE_TOO_LONG':
      return new RoomError('INVALID_MESSAGE', 'validation.messageTooLong');
    case 'VALIDATION_ERROR':
      return new RoomError('INVALID_CODE', 'validation.roomCodeInvalid');
    default:
      return new RoomError('NETWORK_ERROR', 'room.toasts.joinFailed');
  }
}

function toRoomError(error: unknown): RoomError {
  if (error instanceof RoomError) return error;
  if (error instanceof BackendApiError) {
    if (error.code === 'NETWORK_ERROR') {
      return new RoomError('NETWORK_ERROR', 'room.toasts.joinFailed');
    }
    return mapErrorCode(error.code);
  }
  if (error instanceof Error && error.message === 'UNAUTHORIZED') {
    return new RoomError('FORBIDDEN', 'room.errors.FORBIDDEN');
  }
  return new RoomError('NETWORK_ERROR', 'room.toasts.joinFailed');
}

function requireValidRoomCode(rawCode: string): string {
  const roomCode = normalizeRoomCode(rawCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }
  return roomCode;
}

// ---------------------------------------------------------------------------
// 房间操作
// ---------------------------------------------------------------------------

export async function createRoom(input: CreateRoomInput): Promise<RoomSummary> {
  try {
    const room = await backendRequest<BackendRoom>('POST', '/api/rooms', {
      roomName: normalizeRoomName(input.roomName) || FALLBACK_ROOM_NAME,
      maxMembers: Math.min(MAX_MEMBERS, Math.max(MIN_MEMBERS, Math.round(input.maxMembers))),
      isPrivate: input.isPrivate,
    });
    return mapBackendRoom(room);
  } catch (error) {
    throw toRoomError(error);
  }
}

export async function joinRoom(input: JoinRoomInput): Promise<JoinRoomResult> {
  const roomCode = requireValidRoomCode(input.roomCode);
  try {
    const result = await backendRequest<{ room: BackendRoom; alreadyMember: boolean }>(
      'POST',
      `/api/rooms/${roomCode}/join`,
    );
    return { room: mapBackendRoom(result.room), alreadyMember: result.alreadyMember };
  } catch (error) {
    throw toRoomError(error);
  }
}

/** 重新读取房间快照（断线重连 / Socket 事件后恢复成员、聊天与播放状态） */
export async function getRoom(roomCodeInput: string): Promise<RoomSummary> {
  const roomCode = requireValidRoomCode(roomCodeInput);
  try {
    const room = await backendRequest<BackendRoom>('GET', `/api/rooms/${roomCode}`);
    return mapBackendRoom(room);
  } catch (error) {
    throw toRoomError(error);
  }
}

function buildVideoPayload(url: string): { sourceUrl: string; duration?: number } {
  const trimmed = url.trim();
  if (trimmed === DEMO_VIDEO_URL) {
    return { sourceUrl: trimmed, duration: DEMO_VIDEO_META.duration };
  }
  const result = validateVideoUrl(trimmed);
  if ('error' in result) {
    throw new RoomError('INVALID_VIDEO', result.error);
  }
  return { sourceUrl: result.url };
}

/**
 * 添加或更换视频（仅房主可操作）
 * - mode = 'add'：追加到播放列表；已有当前视频时不打断播放
 * - mode = 'replace'：替换指定项（缺省当前视频）并切换为当前视频
 */
export async function addRoomVideo(input: AddRoomVideoInput): Promise<RoomSummary> {
  const roomCode = requireValidRoomCode(input.roomCode);
  const payload = buildVideoPayload(input.url);
  try {
    if (input.mode === 'replace') {
      const snapshot = await backendRequest<BackendPlaylistSnapshot>(
        'GET',
        `/api/rooms/${roomCode}/playlist`,
      );
      const sorted = [...snapshot.playlist].sort((a, b) => a.order - b.order);
      const target =
        typeof input.targetIndex === 'number' &&
        input.targetIndex >= 0 &&
        input.targetIndex < sorted.length
          ? sorted[input.targetIndex]
          : snapshot.currentItem ?? sorted[0];
      if (target) {
        await backendRequest<BackendPlaylistSnapshot>(
          'PATCH',
          `/api/rooms/${roomCode}/playlist/${target.id}`,
          payload,
        );
        await backendRequest<BackendPlaylistSnapshot>(
          'POST',
          `/api/rooms/${roomCode}/playlist/${target.id}/select`,
        );
        return await getRoom(roomCode);
      }
    }
    await backendRequest<BackendPlaylistSnapshot>(
      'POST',
      `/api/rooms/${roomCode}/playlist`,
      payload,
    );
    return await getRoom(roomCode);
  } catch (error) {
    throw toRoomError(error);
  }
}

export async function selectRoomVideo(input: SelectRoomVideoInput): Promise<RoomSummary> {
  const roomCode = requireValidRoomCode(input.roomCode);
  try {
    const snapshot = await backendRequest<BackendPlaylistSnapshot>(
      'GET',
      `/api/rooms/${roomCode}/playlist`,
    );
    const sorted = [...snapshot.playlist].sort((a, b) => a.order - b.order);
    const target = sorted[input.index];
    if (!target) {
      throw new RoomError('INVALID_VIDEO', 'room.errors.INVALID_VIDEO');
    }
    await backendRequest<BackendPlaylistSnapshot>(
      'POST',
      `/api/rooms/${roomCode}/playlist/${target.id}/select`,
    );
    return await getRoom(roomCode);
  } catch (error) {
    throw toRoomError(error);
  }
}

export async function removeRoomVideo(input: RemoveRoomVideoInput): Promise<RoomSummary> {
  const roomCode = requireValidRoomCode(input.roomCode);
  try {
    const snapshot = await backendRequest<BackendPlaylistSnapshot>(
      'GET',
      `/api/rooms/${roomCode}/playlist`,
    );
    const sorted = [...snapshot.playlist].sort((a, b) => a.order - b.order);
    const target = sorted[input.index];
    if (!target) {
      throw new RoomError('INVALID_VIDEO', 'room.errors.INVALID_VIDEO');
    }
    await backendRequest<BackendPlaylistSnapshot>(
      'DELETE',
      `/api/rooms/${roomCode}/playlist/${target.id}`,
    );
    return await getRoom(roomCode);
  } catch (error) {
    throw toRoomError(error);
  }
}

/** 更新共享播放状态（通过 Socket.IO 通知后端，房主权限由服务端校验） */
export async function updatePlayback(input: UpdatePlaybackInput): Promise<RoomSummary> {
  const roomCode = requireValidRoomCode(input.roomCode);
  try {
    const socket = await ensureConnectedRoomSocket(roomCode);
    const event = input.status === 'playing' ? 'playback:play' : 'playback:pause';
    const response = await emitWithAck<BackendSocketAck>(socket, event, {
      roomCode,
      currentTime: input.currentTime,
      ...(typeof input.duration === 'number' && input.duration > 0
        ? { duration: input.duration }
        : {}),
    });
    if (!response.ok) {
      throw mapErrorCode(response.error?.code);
    }
    return await getRoom(roomCode);
  } catch (error) {
    throw toRoomError(error);
  }
}

/** 发送聊天消息（通过 Socket.IO；使用 clientMessageId 保证重试幂等） */
export async function sendChatMessage(input: SendMessageInput): Promise<RoomSummary> {
  const roomCode = requireValidRoomCode(input.roomCode);
  const text = input.text.replace(/\r\n?/g, '\n').trim();
  if (!text) {
    throw new RoomError('INVALID_MESSAGE', 'validation.messageEmpty');
  }
  if (Array.from(text).length > CHAT_MESSAGE_MAX_LENGTH) {
    throw new RoomError('INVALID_MESSAGE', 'validation.messageTooLong');
  }
  try {
    const socket = await ensureConnectedRoomSocket(roomCode);
    const response = await emitWithAck<BackendSocketAck>(socket, 'chat:send', {
      roomCode,
      content: text,
      clientMessageId: input.clientMessageId,
    });
    if (!response.ok) {
      throw mapErrorCode(response.error?.code);
    }
    return await getRoom(roomCode);
  } catch (error) {
    throw toRoomError(error);
  }
}

/** 房主主动关闭房间：立即关闭并清理临时运行数据 */
export async function closeRoom(input: CloseRoomInput): Promise<void> {
  const roomCode = requireValidRoomCode(input.roomCode);
  try {
    await backendRequest<{ closed: boolean }>('POST', `/api/rooms/${roomCode}/close`);
    disconnectRoomSocket();
  } catch (error) {
    throw toRoomError(error);
  }
}

/** 退出房间：房主退出但仍有成员时由服务端转移 Host */
export async function leaveRoom(input: LeaveRoomInput): Promise<LeaveRoomResult> {
  const roomCode = requireValidRoomCode(input.roomCode);
  try {
    const result = await backendRequest<{
      closed: boolean;
      inactive?: boolean;
      newHostId?: string;
      newHostNickname?: string;
    }>('POST', `/api/rooms/${roomCode}/leave`);
    disconnectRoomSocket();
    return {
      closed: result.closed,
      inactive: result.inactive,
      newHostId: result.newHostId,
      newHostNickname: result.newHostNickname,
    };
  } catch (error) {
    throw toRoomError(error);
  }
}

export { connectRoomSocket };
