import i18n from '../i18n';

/**
 * 房间相关操作（ROOM-01 ~ ROOM-14 / VIDEO-01 ~ VIDEO-11）
 *
 * 当前为前端 Mock 实现：用 localStorage 记录演示房间、播放状态与聊天消息，
 * 以便在没有后端接口时完整体验创建 / 加入 / 观影 / 聊天流程。
 * 后续接入服务端后，将各方法内部替换为真实请求即可。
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

export interface ChatMessage {
  id: string;
  userId: string;
  nickname: string;
  avatar: string;
  text: string;
  sentAt: string;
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
  | 'INVALID_MESSAGE';

/** 房间关闭原因：仅记录在安全日志中，用于审计与排查 */
export type RoomCloseReason = 'host-closed' | 'empty-timeout' | 'max-lifetime';

/** 关闭后的必要安全日志（不包含视频、聊天消息等临时运行数据） */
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
export const CHAT_MESSAGE_MAX_LENGTH = 300;

/** 空房间等待清理时间：所有成员离开后开始计算 30 分钟 */
export const EMPTY_ROOM_TTL_MS = 30 * 60 * 1000;
/** 房间最长生命周期：从创建开始计算 24 小时 */
export const ROOM_MAX_LIFETIME_MS = 24 * 60 * 60 * 1000;

/** 内置演示视频：在添加视频弹窗中通过「Try demo video」或 demo://frozen 添加，便于无真实视频源时体验 */
export const DEMO_VIDEO_URL = 'demo://frozen';
export const DEMO_VIDEO_META = {
  url: DEMO_VIDEO_URL,
  title: 'Frozen',
  source: 'Disney · Animation',
  duration: 6137,
} as const;

// 去掉容易混淆的 I / O / 0 / 1，降低房间号输错概率
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_PATTERN = /^[A-Z0-9]{5}$/;
/** 活跃 / 等待清理中的房间运行数据（关闭或过期后立即清理） */
export const ROOM_STORAGE_KEY = 'reelunion.mock.rooms';
/** 房间关闭后保留的必要安全日志（独立于临时运行数据） */
export const ROOM_AUDIT_STORAGE_KEY = 'reelunion.mock.roomAuditLog';
const MAX_AUDIT_LOG_ENTRIES = 200;

/** 去除控制字符并合并多余空白 */
export function normalizeRoomName(raw: string): string {
  const visible = Array.from(raw)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code > 0x1f && code !== 0x7f;
    })
    .join('');
  return visible.replace(/\s+/g, ' ').trim();
}

/** 校验房间名称，返回错误文案的 i18n key；合法时返回 null（允许留空，提交时使用默认名称） */
export function validateRoomName(raw: string): string | null {
  const length = Array.from(normalizeRoomName(raw)).length;
  if (length > ROOM_NAME_MAX_LENGTH) {
    return 'validation.roomNameTooLong';
  }
  return null;
}

/** 仅保留字母数字并转为大写，同时限制长度 */
export function normalizeRoomCode(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, ROOM_CODE_LENGTH);
}

/** 校验房间号格式，返回错误文案的 i18n key；合法时返回 null */
export function validateRoomCode(code: string): string | null {
  if (!code) return 'validation.roomCodeRequired';
  if (!ROOM_CODE_PATTERN.test(code)) return 'validation.roomCodeInvalid';
  return null;
}

/**
 * 从邀请链接中解析房间号（PRD 4.4.3：邀请链接形式为 /room/:roomCode）。
 * 支持完整链接、相对路径，以及直接输入的房间号；无法识别时返回 null。
 */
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

/** 校验视频地址（VIDEO-02）：V0.1 支持 http(s) 的 .mp4 / .webm 视频直链；错误返回 i18n key */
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
  return /\.webm$/i.test(url.trim()) ? 'WebM' : 'MP4';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

function generateRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(
    bytes,
    (byte) => ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length],
  ).join('');
}

/** 从视频地址推导展示标题（取文件名并转为可读文本） */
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

function isStoredRoom(value: unknown): value is RoomSummary {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.roomId === 'string' &&
    typeof candidate.roomCode === 'string' &&
    typeof candidate.roomName === 'string'
  );
}

/** 补齐旧数据缺失的字段，保证房间页读取安全 */
function normalizeRoom(room: RoomSummary): RoomSummary {
  const createdAt = typeof room.createdAt === 'string' ? room.createdAt : new Date().toISOString();
  const members = Array.isArray(room.members) ? room.members : [];
  const video = room.video ?? null;
  // 旧数据没有视频列表：有当前视频时回填为单项列表
  const videos = Array.isArray(room.videos) ? room.videos : video ? [video] : [];
  // 旧数据缺少 emptySince：空房间以创建时间兜底，有人房间始终为 null
  const emptySince =
    members.length === 0
      ? typeof room.emptySince === 'string' && Number.isFinite(Date.parse(room.emptySince))
        ? room.emptySince
        : createdAt
      : null;

  return {
    ...room,
    hostId: typeof room.hostId === 'string' ? room.hostId : (members[0]?.userId ?? ''),
    maxMembers: typeof room.maxMembers === 'number' ? room.maxMembers : MAX_MEMBERS,
    isPrivate: typeof room.isPrivate === 'boolean' ? room.isPrivate : true,
    status: room.status === 'watching' || room.status === 'closed' ? room.status : 'waiting',
    members,
    inviteUrl:
      typeof room.inviteUrl === 'string'
        ? room.inviteUrl
        : `${window.location.origin}/room/${room.roomCode}`,
    emptySince,
    video,
    videos,
    playback: room.playback ?? {
      status: 'paused',
      currentTime: 0,
      duration: 0,
      updatedAt: createdAt,
      updatedBy: room.hostId ?? '',
    },
    messages: Array.isArray(room.messages) ? room.messages : [],
  };
}

function readMockRooms(): Record<string, RoomSummary> {
  try {
    const raw = localStorage.getItem(ROOM_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const entries = Object.entries(parsed as Record<string, unknown>)
      .filter(([, room]) => isStoredRoom(room))
      .map(([code, room]) => [code, normalizeRoom(room as RoomSummary)]);
    return Object.fromEntries(entries) as Record<string, RoomSummary>;
  } catch {
    return {};
  }
}

function writeMockRooms(rooms: Record<string, RoomSummary>): void {
  try {
    localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // 忽略存储失败，不影响本次演示流程
  }
}

function isAuditLogEntry(value: unknown): value is RoomAuditLogEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.roomCode === 'string' &&
    typeof entry.createdAt === 'string' &&
    typeof entry.closedAt === 'string' &&
    (entry.reason === 'host-closed' ||
      entry.reason === 'empty-timeout' ||
      entry.reason === 'max-lifetime') &&
    typeof entry.hostId === 'string' &&
    typeof entry.lastMemberCount === 'number'
  );
}

function readAuditLog(): RoomAuditLogEntry[] {
  try {
    const raw = localStorage.getItem(ROOM_AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isAuditLogEntry) : [];
  } catch {
    return [];
  }
}

function appendAuditLog(entry: RoomAuditLogEntry): void {
  try {
    const log = [...readAuditLog(), entry].slice(-MAX_AUDIT_LOG_ENTRIES);
    localStorage.setItem(ROOM_AUDIT_STORAGE_KEY, JSON.stringify(log));
  } catch {
    // 忽略存储失败
  }
}

function isClosedRoomCode(roomCode: string): boolean {
  return readAuditLog().some((entry) => entry.roomCode === roomCode);
}

/**
 * 关闭 / 过期房间：立即清理临时运行数据（成员、视频、播放状态、聊天消息等），
 * 仅向独立的安全日志追加最小审计信息（房间号、时间、原因、房主与人数）。
 */
function closeAndLog(
  rooms: Record<string, RoomSummary>,
  code: string,
  room: RoomSummary,
  reason: RoomCloseReason,
  nowMs: number,
): void {
  delete rooms[code];
  appendAuditLog({
    roomCode: room.roomCode,
    createdAt: room.createdAt,
    closedAt: new Date(nowMs).toISOString(),
    reason,
    hostId: room.hostId,
    lastMemberCount: room.members.length,
  });
}

/**
 * 生命周期清理：
 * - 已关闭房间：立即清理
 * - 所有成员离开（Inactive）：等待 30 分钟后过期清理，期间允许重新加入
 * - 任意房间：创建后超过 24 小时过期清理
 */
function sweepRooms(rooms: Record<string, RoomSummary>, nowMs = Date.now()): boolean {
  let changed = false;

  for (const [code, room] of Object.entries(rooms)) {
    if (room.status === 'closed') {
      closeAndLog(rooms, code, room, 'host-closed', nowMs);
      changed = true;
      continue;
    }

    const createdAtMs = Date.parse(room.createdAt);
    const maxDeadline = Number.isFinite(createdAtMs)
      ? createdAtMs + ROOM_MAX_LIFETIME_MS
      : nowMs + ROOM_MAX_LIFETIME_MS;

    if (room.members.length === 0) {
      const emptySinceMs = room.emptySince ? Date.parse(room.emptySince) : NaN;
      if (!Number.isFinite(emptySinceMs)) {
        room.emptySince = new Date(nowMs).toISOString();
        changed = true;
        continue;
      }

      const emptyDeadline = emptySinceMs + EMPTY_ROOM_TTL_MS;
      if (nowMs >= emptyDeadline || nowMs >= maxDeadline) {
        const reason: RoomCloseReason =
          emptyDeadline <= maxDeadline ? 'empty-timeout' : 'max-lifetime';
        closeAndLog(rooms, code, room, reason, nowMs);
        changed = true;
      }
    } else {
      if (room.emptySince !== null) {
        room.emptySince = null;
        changed = true;
      }
      if (nowMs >= maxDeadline) {
        closeAndLog(rooms, code, room, 'max-lifetime', nowMs);
        changed = true;
      }
    }
  }

  return changed;
}

function getNextExpiryAt(rooms: Record<string, RoomSummary>): number | null {
  let next: number | null = null;
  const consider = (deadline: number) => {
    next = next === null ? deadline : Math.min(next, deadline);
  };

  for (const room of Object.values(rooms)) {
    if (room.status === 'closed') return Date.now();

    const createdAtMs = Date.parse(room.createdAt);
    if (Number.isFinite(createdAtMs)) consider(createdAtMs + ROOM_MAX_LIFETIME_MS);

    if (room.members.length === 0 && room.emptySince) {
      const emptySinceMs = Date.parse(room.emptySince);
      if (Number.isFinite(emptySinceMs)) consider(emptySinceMs + EMPTY_ROOM_TTL_MS);
    }
  }
  return next;
}

let cleanupTimer: number | null = null;

/** 立即安排下一次清理（关闭 / 过期后自动清理运行数据） */
function scheduleCleanup(rooms: Record<string, RoomSummary>): void {
  if (typeof window === 'undefined') return;
  if (cleanupTimer !== null) {
    window.clearTimeout(cleanupTimer);
    cleanupTimer = null;
  }

  const nextAt = getNextExpiryAt(rooms);
  if (nextAt === null) return;

  const waitMs = Math.max(0, nextAt - Date.now()) + 100;
  cleanupTimer = window.setTimeout(() => {
    cleanupTimer = null;
    loadRooms();
  }, waitMs);
}

/** 读取房间前统一执行一次生命周期清理 */
function loadRooms(): Record<string, RoomSummary> {
  const rooms = readMockRooms();
  const changed = sweepRooms(rooms);
  if (changed) writeMockRooms(rooms);
  scheduleCleanup(rooms);
  return rooms;
}

function missingRoomError(roomCode: string): RoomError {
  return isClosedRoomCode(roomCode)
    ? new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED')
    : new RoomError('ROOM_NOT_FOUND', 'room.errors.ROOM_NOT_FOUND');
}

function requireRoom(rawCode: string): RoomSummary {
  const roomCode = normalizeRoomCode(rawCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }

  const room = loadRooms()[roomCode];
  if (!room) {
    throw missingRoomError(roomCode);
  }
  return room;
}

/** 确保房间内始终存在一名房主（用于重新加入等场景） */
function ensureHostPresent(room: RoomSummary): void {
  const hostMember = room.members.find((member) => member.role === 'host');
  if (hostMember) {
    room.hostId = hostMember.userId;
    return;
  }

  const fallback =
    room.members.find((member) => member.userId === room.hostId) ?? room.members[0];
  if (!fallback) return;

  room.hostId = fallback.userId;
  room.members = room.members.map((member) => ({
    ...member,
    role: member.userId === fallback.userId ? 'host' : 'member',
  }));
}

function saveRoom(room: RoomSummary): void {
  const rooms = loadRooms();
  rooms[room.roomCode] = room;
  writeMockRooms(rooms);
  scheduleCleanup(rooms);
}

function ensureHost(room: RoomSummary, userId: string): void {
  if (room.hostId !== userId) {
    throw new RoomError('FORBIDDEN', 'room.errors.FORBIDDEN');
  }
}

export async function createRoom(input: CreateRoomInput): Promise<RoomSummary> {
  await delay(800);

  const rooms = loadRooms();
  let roomCode = generateRoomCode();
  while (rooms[roomCode]) {
    roomCode = generateRoomCode();
  }

  const createdAt = new Date().toISOString();

  // 新创建的房间不预置视频，进入房间后由房主通过「Add Video」弹窗添加
  const room: RoomSummary = {
    roomId: `room_${randomHex(8)}`,
    roomCode,
    roomName: normalizeRoomName(input.roomName) || FALLBACK_ROOM_NAME,
    hostId: input.host.userId,
    maxMembers: Math.min(MAX_MEMBERS, Math.max(MIN_MEMBERS, Math.round(input.maxMembers))),
    isPrivate: input.isPrivate,
    status: 'waiting',
    members: [
      {
        userId: input.host.userId,
        nickname: input.host.nickname,
        avatar: input.host.avatarText,
        role: 'host',
        status: 'online',
        joinedAt: createdAt,
      },
    ],
    inviteUrl: `${window.location.origin}/room/${roomCode}`,
    createdAt,
    emptySince: null,
    video: null,
    videos: [],
    playback: {
      status: 'paused',
      currentTime: 0,
      duration: 0,
      updatedAt: createdAt,
      updatedBy: input.host.userId,
    },
    messages: [],
  };

  rooms[roomCode] = room;
  writeMockRooms(rooms);
  scheduleCleanup(rooms);
  return room;
}

export async function joinRoom(input: JoinRoomInput): Promise<JoinRoomResult> {
  const roomCode = normalizeRoomCode(input.roomCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }

  await delay(600);

  const rooms = loadRooms();
  const room = rooms[roomCode];
  if (!room) {
    throw missingRoomError(roomCode);
  }
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }

  const members = room.members;
  const existing = members.find((member) => member.userId === input.guest.userId);
  if (existing) {
    existing.status = 'online';
    room.emptySince = null;
    ensureHostPresent(room);
    saveRoom(room);
    return { room, alreadyMember: true };
  }

  if (members.length >= room.maxMembers) {
    throw new RoomError('ROOM_FULL', 'room.errors.ROOM_FULL');
  }

  // 所有成员离开后的 Inactive 房间在过期前允许重新加入：清空等待计时并恢复 Active
  const reactivating = members.length === 0;
  const hasHost = members.some(
    (member) => member.role === 'host' && member.userId === room.hostId,
  );
  const member: RoomMember = {
    userId: input.guest.userId,
    nickname: input.guest.nickname,
    avatar: input.guest.avatarText,
    role: reactivating && !hasHost ? 'host' : 'member',
    status: 'online',
    joinedAt: new Date().toISOString(),
  };
  room.members = [...members, member];

  if (reactivating) {
    room.emptySince = null;
    room.status = 'waiting';
    if (member.role === 'host') room.hostId = member.userId;
  }
  ensureHostPresent(room);
  saveRoom(room);
  return { room, alreadyMember: false };
}

/** 重新读取房间快照（断线重连后用于恢复成员、聊天与播放状态） */
export async function getRoom(roomCode: string): Promise<RoomSummary> {
  await delay(120);
  return requireRoom(roomCode);
}

/**
 * 添加或更换视频（VIDEO-01 / VIDEO-09，仅房主可操作）
 * - mode = 'add'：将新视频追加到房间视频列表；已有正在播放的视频时保持原视频与播放状态不变，
 *   仅在房间还没有视频时才设为当前视频
 * - mode = 'replace'：用新视频替换当前视频在列表中的位置，并设为当前视频
 */
export async function addRoomVideo(input: AddRoomVideoInput): Promise<RoomSummary> {
  await delay(400);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }
  ensureHost(room, input.userId);

  const now = new Date().toISOString();
  let video: RoomVideo;

  if (input.url.trim() === DEMO_VIDEO_URL) {
    video = { ...DEMO_VIDEO_META, isDemo: true, addedBy: input.userId, addedAt: now };
  } else {
    const result = validateVideoUrl(input.url);
    if ('error' in result) {
      throw new RoomError('INVALID_VIDEO', result.error);
    }
    video = {
      url: result.url,
      title: deriveVideoTitle(result.url),
      source: `${getVideoFormat(result.url)} · Direct Link`,
      duration: 0,
      isDemo: false,
      addedBy: input.userId,
      addedAt: now,
    };
  }

  const current = room.video;
  const currentIndex = current
    ? room.videos.findIndex(
        (item) => item.url === current.url && item.addedAt === current.addedAt,
      )
    : -1;
  const replaceIndex =
    input.mode === 'replace'
      ? typeof input.targetIndex === 'number' &&
        input.targetIndex >= 0 &&
        input.targetIndex < room.videos.length
        ? input.targetIndex
        : currentIndex
      : -1;

  // 追加模式下已有当前视频：只入列，不打断正在播放的视频
  const keepCurrentVideo = input.mode === 'add' && current !== null;

  if (input.mode === 'replace' && replaceIndex >= 0) {
    room.videos = room.videos.map((item, index) => (index === replaceIndex ? video : item));
  } else {
    room.videos = [...room.videos, video];
  }

  if (!keepCurrentVideo) {
    room.video = video;
    room.playback = {
      status: 'paused',
      currentTime: 0,
      duration: video.duration,
      updatedAt: now,
      updatedBy: input.userId,
    };
    room.status = 'waiting';
  }
  saveRoom(room);
  return room;
}

/** 切换当前播放的视频（仅房主可操作），切换后播放状态重置 */
export async function selectRoomVideo(input: SelectRoomVideoInput): Promise<RoomSummary> {
  await delay(150);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }
  ensureHost(room, input.userId);

  const target = room.videos[input.index];
  if (!target) {
    throw new RoomError('INVALID_VIDEO', 'room.errors.INVALID_VIDEO');
  }

  room.video = target;
  room.playback = {
    status: 'paused',
    currentTime: 0,
    duration: target.duration,
    updatedAt: new Date().toISOString(),
    updatedBy: input.userId,
  };
  room.status = 'waiting';
  saveRoom(room);
  return room;
}

/** 从播放列表移除视频（仅房主可操作）；若移除的是当前视频，则自动切到相邻视频 */
export async function removeRoomVideo(input: RemoveRoomVideoInput): Promise<RoomSummary> {
  await delay(150);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }
  ensureHost(room, input.userId);

  const removed = room.videos[input.index];
  if (!removed) {
    throw new RoomError('INVALID_VIDEO', 'room.errors.INVALID_VIDEO');
  }

  const current = room.video;
  const removedCurrent = Boolean(
    current && current.url === removed.url && current.addedAt === removed.addedAt,
  );
  const nextVideos = room.videos.filter((_, index) => index !== input.index);
  room.videos = nextVideos;

  if (removedCurrent) {
    const nextCurrent = nextVideos[input.index] ?? nextVideos[input.index - 1] ?? null;
    const now = new Date().toISOString();
    room.video = nextCurrent;
    room.playback = {
      status: 'paused',
      currentTime: 0,
      duration: nextCurrent?.duration ?? 0,
      updatedAt: now,
      updatedBy: input.userId,
    };
    room.status = 'waiting';
  }

  saveRoom(room);
  return room;
}

/** 更新共享播放状态（播放 / 暂停 / 进度同步，仅房主可操作） */
export async function updatePlayback(input: UpdatePlaybackInput): Promise<RoomSummary> {
  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }
  ensureHost(room, input.userId);

  const duration =
    typeof input.duration === 'number' && input.duration > 0
      ? input.duration
      : room.playback.duration;
  const maxTime = duration > 0 ? duration : Number.MAX_SAFE_INTEGER;
  const currentTime = Math.min(Math.max(0, input.currentTime), maxTime);

  room.playback = {
    status: input.status,
    currentTime: Math.round(currentTime * 10) / 10,
    duration,
    updatedAt: new Date().toISOString(),
    updatedBy: input.userId,
  };
  if (input.status === 'playing') {
    room.status = 'watching';
  }
  saveRoom(room);
  return room;
}

/** 发送聊天消息（仅支持文本，VIDEO/CHAT 相关 PRD 4.5.3-6） */
export async function sendChatMessage(input: SendMessageInput): Promise<RoomSummary> {
  const text = input.text.replace(/\s+/g, ' ').trim();
  if (!text) {
    throw new RoomError('INVALID_MESSAGE', 'validation.messageEmpty');
  }
  if (Array.from(text).length > CHAT_MESSAGE_MAX_LENGTH) {
    throw new RoomError('INVALID_MESSAGE', 'validation.messageTooLong');
  }

  await delay(180);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }

  room.messages = [
    ...room.messages,
    {
      id: `msg_${randomHex(8)}`,
      userId: input.guest.userId,
      nickname: input.guest.nickname,
      avatar: input.guest.avatarText,
      text,
      sentAt: new Date().toISOString(),
    },
  ];
  saveRoom(room);
  return room;
}

/** 房主主动关闭房间：立即关闭、邀请码失效，并立即清理临时运行数据（仅保留安全日志） */
export async function closeRoom(input: CloseRoomInput): Promise<void> {
  const roomCode = normalizeRoomCode(input.roomCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }

  const rooms = loadRooms();
  const room = rooms[roomCode];
  if (!room) {
    throw missingRoomError(roomCode);
  }
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }
  ensureHost(room, input.userId);

  closeAndLog(rooms, roomCode, room, 'host-closed', Date.now());
  writeMockRooms(rooms);
  scheduleCleanup(rooms);
}

/**
 * 退出房间（ROOM-10 / ROOM-11）：
 * - 房主退出但仍有其他成员：转移 Host 权限，房间继续运行
 * - 所有成员都已离开：房间进入 Inactive，保留 30 分钟供重新加入，超时后自动清理
 */
export async function leaveRoom(input: LeaveRoomInput): Promise<LeaveRoomResult> {
  const roomCode = normalizeRoomCode(input.roomCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }

  const rooms = loadRooms();
  const room = rooms[roomCode];
  if (!room) {
    throw missingRoomError(roomCode);
  }
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', 'room.errors.ROOM_CLOSED');
  }

  const leaving = room.members.find((member) => member.userId === input.userId);
  if (!leaving) {
    return { closed: false };
  }

  const wasHost = room.hostId === input.userId || leaving.role === 'host';
  room.members = room.members.filter((member) => member.userId !== input.userId);

  if (room.members.length > 0) {
    room.emptySince = null;
    if (wasHost) {
      const nextHost = room.members[0];
      room.hostId = nextHost.userId;
      room.members = room.members.map((member) => ({
        ...member,
        role: member.userId === nextHost.userId ? 'host' : 'member',
      }));
    } else {
      ensureHostPresent(room);
    }
    saveRoom(room);

    const newHost = wasHost
      ? room.members.find((member) => member.userId === room.hostId)
      : undefined;
    return {
      closed: false,
      newHostId: newHost?.userId,
      newHostNickname: newHost?.nickname,
    };
  }

  // 所有成员离开：进入 Inactive（等待清理），保留播放进度与列表以便过期前重新加入
  const nowIso = new Date().toISOString();
  room.members = [];
  room.emptySince = nowIso;
  room.status = 'waiting';
  room.playback = {
    ...room.playback,
    status: 'paused',
    updatedAt: nowIso,
    updatedBy: room.hostId,
  };
  saveRoom(room);
  return { closed: false, inactive: true };
}
