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
}

export type RoomErrorCode =
  | 'INVALID_CODE'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_CLOSED'
  | 'ROOM_FULL'
  | 'FORBIDDEN'
  | 'INVALID_VIDEO'
  | 'INVALID_MESSAGE';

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
const MOCK_STORAGE_KEY = 'reelunion.mock.rooms';
const UNSUPPORTED_VIDEO_MESSAGE = '暂不支持该视频来源，请输入有效的视频地址';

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

/** 校验房间名称，返回错误文案；合法时返回 null（允许留空，提交时使用默认名称） */
export function validateRoomName(raw: string): string | null {
  const length = Array.from(normalizeRoomName(raw)).length;
  if (length > ROOM_NAME_MAX_LENGTH) {
    return `房间名称最多 ${ROOM_NAME_MAX_LENGTH} 个字符`;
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

/** 校验房间号格式，返回错误文案；合法时返回 null */
export function validateRoomCode(code: string): string | null {
  if (!code) return '请输入房间号';
  if (!ROOM_CODE_PATTERN.test(code)) return '房间号格式不正确';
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

/** 校验视频地址（VIDEO-02）：V0.1 支持 http(s) 的 .mp4 / .webm 视频直链 */
export function validateVideoUrl(raw: string): { url: string } | { error: string } {
  const value = raw.trim();
  if (!value) return { error: '请输入视频地址' };

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { error: UNSUPPORTED_VIDEO_MESSAGE };
  }

  if (!/^https?:$/.test(parsed.protocol) || !/\.(mp4|webm)$/i.test(parsed.pathname)) {
    return { error: UNSUPPORTED_VIDEO_MESSAGE };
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
    if (!name) return 'Untitled Video';
    return name.replace(/\b\w/g, (char) => char.toUpperCase());
  } catch {
    return 'Untitled Video';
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
    const raw = localStorage.getItem(MOCK_STORAGE_KEY);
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
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // 忽略存储失败，不影响本次演示流程
  }
}

function requireRoom(rawCode: string): RoomSummary {
  const roomCode = normalizeRoomCode(rawCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }

  const room = readMockRooms()[roomCode];
  if (!room) {
    throw new RoomError('ROOM_NOT_FOUND', '未找到该房间');
  }
  return room;
}

function saveRoom(room: RoomSummary): void {
  const rooms = readMockRooms();
  rooms[room.roomCode] = room;
  writeMockRooms(rooms);
}

function ensureHost(room: RoomSummary, userId: string): void {
  if (room.hostId !== userId) {
    throw new RoomError('FORBIDDEN', '仅房主可以执行该操作');
  }
}

export async function createRoom(input: CreateRoomInput): Promise<RoomSummary> {
  await delay(800);

  const rooms = readMockRooms();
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
  return room;
}

export async function joinRoom(input: JoinRoomInput): Promise<JoinRoomResult> {
  const roomCode = normalizeRoomCode(input.roomCode);
  const formatError = validateRoomCode(roomCode);
  if (formatError) {
    throw new RoomError('INVALID_CODE', formatError);
  }

  await delay(600);

  const rooms = readMockRooms();
  const room = rooms[roomCode];
  if (!room) {
    throw new RoomError('ROOM_NOT_FOUND', '未找到该房间');
  }
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', '该房间已关闭');
  }

  const members = room.members;
  const existing = members.find((member) => member.userId === input.guest.userId);
  if (existing) {
    existing.status = 'online';
    saveRoom(room);
    return { room, alreadyMember: true };
  }

  if (members.length >= room.maxMembers) {
    throw new RoomError('ROOM_FULL', '该房间人数已满');
  }

  const member: RoomMember = {
    userId: input.guest.userId,
    nickname: input.guest.nickname,
    avatar: input.guest.avatarText,
    role: 'member',
    status: 'online',
    joinedAt: new Date().toISOString(),
  };
  room.members = [...members, member];
  saveRoom(room);
  return { room, alreadyMember: false };
}

/**
 * 添加或更换视频（VIDEO-01 / VIDEO-09，仅房主可操作）
 * - mode = 'add'：将新视频追加到房间视频列表，并切换为当前视频
 * - mode = 'replace'：用新视频替换当前视频在列表中的位置
 */
export async function addRoomVideo(input: AddRoomVideoInput): Promise<RoomSummary> {
  await delay(400);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', '该房间已关闭');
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

  if (input.mode === 'replace' && replaceIndex >= 0) {
    room.videos = room.videos.map((item, index) => (index === replaceIndex ? video : item));
  } else {
    room.videos = [...room.videos, video];
  }

  room.video = video;
  room.playback = {
    status: 'paused',
    currentTime: 0,
    duration: video.duration,
    updatedAt: now,
    updatedBy: input.userId,
  };
  room.status = 'waiting';
  saveRoom(room);
  return room;
}

/** 切换当前播放的视频（仅房主可操作），切换后播放状态重置 */
export async function selectRoomVideo(input: SelectRoomVideoInput): Promise<RoomSummary> {
  await delay(150);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', '该房间已关闭');
  }
  ensureHost(room, input.userId);

  const target = room.videos[input.index];
  if (!target) {
    throw new RoomError('INVALID_VIDEO', '未找到该视频');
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
    throw new RoomError('ROOM_CLOSED', '该房间已关闭');
  }
  ensureHost(room, input.userId);

  const removed = room.videos[input.index];
  if (!removed) {
    throw new RoomError('INVALID_VIDEO', '未找到该视频');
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
    throw new RoomError('ROOM_CLOSED', '该房间已关闭');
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
    throw new RoomError('INVALID_MESSAGE', '消息内容不能为空');
  }
  if (Array.from(text).length > CHAT_MESSAGE_MAX_LENGTH) {
    throw new RoomError('INVALID_MESSAGE', `消息最多 ${CHAT_MESSAGE_MAX_LENGTH} 个字符`);
  }

  await delay(180);

  const room = requireRoom(input.roomCode);
  if (room.status === 'closed') {
    throw new RoomError('ROOM_CLOSED', '该房间已关闭');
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

/** 退出房间（ROOM-10 / ROOM-11）：普通成员退出释放名额，房主退出关闭房间 */
export async function leaveRoom(input: LeaveRoomInput): Promise<LeaveRoomResult> {
  const room = requireRoom(input.roomCode);

  if (room.hostId === input.userId) {
    room.status = 'closed';
    saveRoom(room);
    return { closed: true };
  }

  room.members = room.members.filter((member) => member.userId !== input.userId);
  saveRoom(room);
  return { closed: false };
}
