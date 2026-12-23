import type { Realtime } from '../../realtime/realtime.js';
import { SOCKET_EVENTS } from '../../socket/events.js';
import type {
  ChatMessage,
  GuestUser,
  PlaybackState,
  PlaylistItem,
  Room,
} from '../../types/domain.js';
import { AppError } from '../../utils/errors.js';
import { nowMs } from '../../utils/time.js';
import type { ChatService } from '../chat/chat.service.js';
import type { RoomService } from '../room/room.service.js';

export interface PlaybackSnapshot {
  playback: PlaybackState;
  currentItem: PlaylistItem | null;
}

function clampTime(value: number, duration: number): number {
  const max = duration > 0 ? duration : Number.MAX_SAFE_INTEGER;
  return Math.round(Math.min(Math.max(0, value), max) * 10) / 10;
}

/** 服务端权威播放状态：仅房主可控制，通过 version 防止旧请求覆盖新状态 */
export class PlaybackService {
  constructor(
    private readonly roomService: RoomService,
    private readonly chatService: ChatService,
    private readonly realtime: Realtime,
  ) {}

  private getCurrentItem(room: Room): PlaylistItem | null {
    if (!room.playback.sourceId) return null;
    return room.playlist.find((item) => item.id === room.playback.sourceId) ?? null;
  }

  private checkVersion(room: Room, expectedVersion?: number): void {
    if (expectedVersion !== undefined && expectedVersion !== room.playback.version) {
      throw new AppError(
        'STALE_PLAYBACK_STATE',
        'Playback state is outdated. Please sync and try again.',
      );
    }
  }

  private snapshot(room: Room): PlaybackSnapshot {
    const currentItem = this.getCurrentItem(room);
    return {
      playback: { ...room.playback },
      currentItem: currentItem ? { ...currentItem } : null,
    };
  }

  private emitState(room: Room): PlaybackSnapshot {
    const snapshot = this.snapshot(room);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playbackState, {
      roomCode: room.roomCode,
      ...snapshot,
    });
    return snapshot;
  }

  getPlayback(roomCode: string, user: GuestUser): PlaybackSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    return this.snapshot(room);
  }

  play(roomCode: string, user: GuestUser, input: { currentTime?: number; duration?: number; playbackRate?: number; expectedVersion?: number }): PlaybackSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const currentItem = this.getCurrentItem(room);
    if (!currentItem) {
      throw new AppError('NO_PLAYLIST_ITEM', 'No video is currently selected');
    }
    this.checkVersion(room, input.expectedVersion);

    const now = nowMs();
    const previousStatus = room.playback.status;
    const duration =
      input.duration && input.duration > 0
        ? input.duration
        : currentItem.duration && currentItem.duration > 0
          ? currentItem.duration
          : room.playback.duration;
    const currentTime = clampTime(input.currentTime ?? room.playback.currentTime, duration);
    room.playback = {
      sourceId: currentItem.id,
      status: 'playing',
      currentTime,
      duration,
      playbackRate: input.playbackRate ?? room.playback.playbackRate ?? 1,
      updatedAt: now,
      updatedBy: user.userId,
      version: room.playback.version + 1,
    };
    room.status = 'watching';
    room.playlist = room.playlist.map((item) => ({
      ...item,
      ...(item.id === currentItem.id
        ? { status: 'playing' as const, ...(duration > 0 ? { duration } : {}) }
        : {}),
    }));
    room.updatedAt = now;

    let systemMessage: ChatMessage | null = null;
    if (previousStatus !== 'playing') {
      systemMessage = this.chatService.appendSystemMessage(
        room,
        'playbackSynced',
        'Playback synchronized.',
      );
    }

    this.roomService.saveRoom(room);
    const snapshot = this.emitState(room);
    if (systemMessage) this.chatService.broadcastMessage(room.roomCode, systemMessage);
    return snapshot;
  }

  pause(roomCode: string, user: GuestUser, input: { currentTime?: number; duration?: number; expectedVersion?: number }): PlaybackSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const currentItem = this.getCurrentItem(room);
    if (!currentItem) {
      throw new AppError('NO_PLAYLIST_ITEM', 'No video is currently selected');
    }
    this.checkVersion(room, input.expectedVersion);

    const now = nowMs();
    const duration = input.duration && input.duration > 0 ? input.duration : room.playback.duration;
    if (input.duration && input.duration > 0) {
      room.playlist = room.playlist.map((item) =>
        item.id === currentItem.id ? { ...item, duration } : item,
      );
    }
    room.playback = {
      ...room.playback,
      status: 'paused',
      currentTime: clampTime(input.currentTime ?? room.playback.currentTime, duration),
      duration,
      updatedAt: now,
      updatedBy: user.userId,
      version: room.playback.version + 1,
    };
    room.updatedAt = now;
    this.roomService.saveRoom(room);
    return this.emitState(room);
  }

  seek(roomCode: string, user: GuestUser, input: { currentTime: number; duration?: number; expectedVersion?: number }): PlaybackSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const currentItem = this.getCurrentItem(room);
    if (!currentItem) {
      throw new AppError('NO_PLAYLIST_ITEM', 'No video is currently selected');
    }
    this.checkVersion(room, input.expectedVersion);

    const now = nowMs();
    const duration = input.duration && input.duration > 0 ? input.duration : room.playback.duration;
    if (input.duration && input.duration > 0) {
      room.playlist = room.playlist.map((item) =>
        item.id === currentItem.id ? { ...item, duration } : item,
      );
    }
    room.playback = {
      ...room.playback,
      status: room.playback.status === 'empty' ? 'ready' : room.playback.status,
      currentTime: clampTime(input.currentTime, duration),
      duration,
      updatedAt: now,
      updatedBy: user.userId,
      version: room.playback.version + 1,
    };
    room.updatedAt = now;
    this.roomService.saveRoom(room);
    return this.emitState(room);
  }

  /** 播放列表当前视频变化时重置播放状态（由 PlaylistService 调用） */
  applySource(room: Room, item: PlaylistItem | null, updatedBy: string): PlaybackState {
    const now = nowMs();
    room.playback = item
      ? {
          sourceId: item.id,
          status: 'ready',
          currentTime: 0,
          duration: item.duration && item.duration > 0 ? item.duration : 0,
          playbackRate: 1,
          updatedAt: now,
          updatedBy,
          version: room.playback.version + 1,
        }
      : {
          sourceId: null,
          status: 'empty',
          currentTime: 0,
          duration: 0,
          playbackRate: 1,
          updatedAt: now,
          updatedBy,
          version: room.playback.version + 1,
        };
    room.status = 'waiting';
    room.updatedAt = now;
    this.roomService.saveRoom(room);
    this.emitState(room);
    return { ...room.playback };
  }

  /** 成员加入 / 重连时仅向该连接同步当前播放状态 */
  syncToSocket(room: Room, socketId: string): void {
    this.realtime.emitToSocket(socketId, SOCKET_EVENTS.playbackSync, {
      roomCode: room.roomCode,
      ...this.snapshot(room),
    });
  }
}
