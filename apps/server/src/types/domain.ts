export type RoomStatus = 'waiting' | 'watching' | 'closed';
export type MemberRole = 'host' | 'member';
export type MemberStatus = 'online' | 'connecting' | 'disconnected';
export type PlaylistItemStatus = 'waiting' | 'playing' | 'played' | 'error';
export type SourceType = 'mp4' | 'webm' | 'hls' | 'embed';
export type PlaybackStatus = 'empty' | 'loading' | 'ready' | 'playing' | 'paused' | 'error';
export type ChatMessageType = 'text' | 'emoji' | 'system';
export type ChatSystemEventType =
  | 'memberJoined'
  | 'memberLeft'
  | 'hostChanged'
  | 'videoChanged'
  | 'playbackSynced';

export interface GuestUser {
  userId: string;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface RoomMember {
  userId: string;
  nickname: string;
  avatar: string;
  role: MemberRole;
  status: MemberStatus;
  joinedAt: number;
  lastSeenAt: number;
}

export interface PlaylistItem {
  id: string;
  roomId: string;
  title: string;
  sourceUrl: string;
  sourceType: SourceType;
  addedBy: string;
  order: number;
  status: PlaylistItemStatus;
  addedAt: number;
  /** 可选时长（秒），由客户端提供或后续元数据解析补充 */
  duration?: number;
}

export interface PlaybackState {
  sourceId: string | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  playbackRate: number;
  updatedAt: number;
  updatedBy: string | null;
  version: number;
}

export interface ChatMessageMetadata {
  eventType?: ChatSystemEventType;
  eventData?: Record<string, string | number>;
}

export interface ChatMessage {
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

export interface Room {
  roomId: string;
  roomCode: string;
  roomName: string;
  hostId: string;
  status: RoomStatus;
  maxMembers: number;
  isPrivate: boolean;
  members: RoomMember[];
  playlist: PlaylistItem[];
  playback: PlaybackState;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  /** 所有成员离开后的时间；房间有人时为 null */
  emptySince: number | null;
}

export type RoomState = Omit<Room, 'messages'>;

export interface RoomWithMessages extends Room {
  messages: ChatMessage[];
}

export type RoomCloseReason = 'host-closed' | 'empty-timeout' | 'max-lifetime';

export interface RoomAuditLogEntry {
  roomId: string;
  roomCode: string;
  hostId: string;
  createdAt: number;
  closedAt: number;
  reason: RoomCloseReason;
}
