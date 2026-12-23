import type { ServerConfig } from '../../config/env.js';
import type { Realtime } from '../../realtime/realtime.js';
import { SOCKET_EVENTS } from '../../socket/events.js';
import type { GuestUser, PlaybackState, PlaylistItem, Room } from '../../types/domain.js';
import { AppError } from '../../utils/errors.js';
import { createId } from '../../utils/id.js';
import { nowMs } from '../../utils/time.js';
import type { ChatService } from '../chat/chat.service.js';
import type { PlaybackService } from '../playback/playback.service.js';
import type { RoomService } from '../room/room.service.js';
import type { SourceService } from '../source/source.service.js';

export interface PlaylistSnapshot {
  playlist: PlaylistItem[];
  currentItem: PlaylistItem | null;
  playback: PlaybackState;
}

export class PlaylistService {
  constructor(
    private readonly config: ServerConfig,
    private readonly roomService: RoomService,
    private readonly sourceService: SourceService,
    private readonly playbackService: PlaybackService,
    private readonly chatService: ChatService,
    private readonly realtime: Realtime,
  ) {}

  private getCurrentItem(room: Room): PlaylistItem | null {
    if (!room.playback.sourceId) return null;
    return room.playlist.find((item) => item.id === room.playback.sourceId) ?? null;
  }

  private snapshot(room: Room): PlaylistSnapshot {
    const currentItem = this.getCurrentItem(room);
    return {
      playlist: room.playlist.map((item) => ({ ...item })),
      currentItem: currentItem ? { ...currentItem } : null,
      playback: { ...room.playback },
    };
  }

  private emitAdded(room: Room, item: PlaylistItem): void {
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playlistItemAdded, {
      roomCode: room.roomCode,
      item: { ...item },
      playlist: room.playlist.map((entry) => ({ ...entry })),
    });
  }

  private emitCurrentChanged(room: Room): void {
    const currentItem = this.getCurrentItem(room);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playlistCurrentChanged, {
      roomCode: room.roomCode,
      currentItem: currentItem ? { ...currentItem } : null,
    });
  }

  private emitUpdated(room: Room, item: PlaylistItem): void {
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playlistItemUpdated, {
      roomCode: room.roomCode,
      item: { ...item },
      playlist: room.playlist.map((entry) => ({ ...entry })),
    });
  }

  private emitRemoved(room: Room, itemId: string): void {
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playlistItemRemoved, {
      roomCode: room.roomCode,
      itemId,
      playlist: room.playlist.map((entry) => ({ ...entry })),
      currentItem: (() => {
        const current = this.getCurrentItem(room);
        return current ? { ...current } : null;
      })(),
    });
  }

  getPlaylist(roomCode: string, user: GuestUser): PlaylistSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    return this.snapshot(room);
  }

  addItem(
    roomCode: string,
    user: GuestUser,
    input: { title?: string; sourceUrl: string; duration?: number },
  ): PlaylistSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    if (room.playlist.length >= this.config.playlistMaxItems) {
      throw new AppError(
        'PLAYLIST_LIMIT_REACHED',
        `Playlist can contain at most ${this.config.playlistMaxItems} videos`,
      );
    }

    const resolved = this.sourceService.analyze({
      sourceUrl: input.sourceUrl,
      title: input.title,
    });
    const now = nowMs();
    const previousCurrent = this.getCurrentItem(room);
    const isFirst = previousCurrent === null;
    const item: PlaylistItem = {
      id: createId('item'),
      roomId: room.roomId,
      title: resolved.title,
      sourceUrl: resolved.sourceUrl,
      sourceType: resolved.sourceType,
      addedBy: user.userId,
      order: room.playlist.length + 1,
      status: isFirst ? 'playing' : 'waiting',
      addedAt: now,
      ...(input.duration !== undefined ? { duration: input.duration } : {}),
    };
    room.playlist.push(item);
    room.updatedAt = now;

    if (isFirst) {
      this.playbackService.applySource(room, item, user.userId);
      const systemMessage = this.chatService.appendSystemMessage(
        room,
        'videoChanged',
        `Video changed to ${item.title}.`,
        { title: item.title },
      );
      this.roomService.saveRoom(room);
      this.emitAdded(room, item);
      this.emitCurrentChanged(room);
      this.chatService.broadcastMessage(room.roomCode, systemMessage);
    } else {
      this.roomService.saveRoom(room);
      this.emitAdded(room, item);
    }
    return this.snapshot(room);
  }

  updateItem(
    roomCode: string,
    user: GuestUser,
    itemId: string,
    input: { title?: string; sourceUrl?: string; duration?: number },
  ): PlaylistSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const item = room.playlist.find((entry) => entry.id === itemId);
    if (!item) throw new AppError('PLAYLIST_ITEM_NOT_FOUND', 'Playlist item not found');

    const now = nowMs();
    const isCurrent = room.playback.sourceId === item.id;
    const sourceChanged = input.sourceUrl !== undefined;
    if (sourceChanged) {
      const resolved = this.sourceService.analyze({
        sourceUrl: input.sourceUrl!,
        title: input.title,
      });
      item.sourceUrl = resolved.sourceUrl;
      item.sourceType = resolved.sourceType;
      item.title = resolved.title;
    } else if (input.title !== undefined) {
      item.title = input.title;
    }
    if (input.duration !== undefined) item.duration = input.duration;
    room.updatedAt = now;

    let systemMessage = null as ReturnType<ChatService['appendSystemMessage']> | null;
    if (isCurrent && sourceChanged) {
      this.playbackService.applySource(room, item, user.userId);
      systemMessage = this.chatService.appendSystemMessage(
        room,
        'videoChanged',
        `Video changed to ${item.title}.`,
        { title: item.title },
      );
      this.roomService.saveRoom(room);
    } else {
      this.roomService.saveRoom(room);
    }
    this.emitUpdated(room, item);
    if (isCurrent && sourceChanged) this.emitCurrentChanged(room);
    if (systemMessage) this.chatService.broadcastMessage(room.roomCode, systemMessage);
    return this.snapshot(room);
  }

  removeItem(roomCode: string, user: GuestUser, itemId: string): PlaylistSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const index = room.playlist.findIndex((entry) => entry.id === itemId);
    if (index < 0) throw new AppError('PLAYLIST_ITEM_NOT_FOUND', 'Playlist item not found');

    const removed = room.playlist[index];
    const wasCurrent = room.playback.sourceId === removed.id;
    room.playlist.splice(index, 1);
    room.playlist = room.playlist.map((item, orderIndex) => ({
      ...item,
      order: orderIndex + 1,
    }));
    room.updatedAt = nowMs();

    let systemMessage = null as ReturnType<ChatService['appendSystemMessage']> | null;
    if (wasCurrent) {
      const nextCurrent = room.playlist[index] ?? room.playlist[index - 1] ?? null;
      room.playlist = room.playlist.map((item) => ({
        ...item,
        status: item.id === nextCurrent?.id ? ('playing' as const) : item.status,
      }));
      this.playbackService.applySource(room, nextCurrent, user.userId);
      if (nextCurrent) {
        systemMessage = this.chatService.appendSystemMessage(
          room,
          'videoChanged',
          `Video changed to ${nextCurrent.title}.`,
          { title: nextCurrent.title },
        );
      }
      this.roomService.saveRoom(room);
      this.emitRemoved(room, itemId);
      this.emitCurrentChanged(room);
      if (systemMessage) this.chatService.broadcastMessage(room.roomCode, systemMessage);
    } else {
      this.roomService.saveRoom(room);
      this.emitRemoved(room, itemId);
    }
    return this.snapshot(room);
  }

  selectItem(roomCode: string, user: GuestUser, itemId: string): PlaylistSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const target = room.playlist.find((item) => item.id === itemId);
    if (!target) throw new AppError('PLAYLIST_ITEM_NOT_FOUND', 'Playlist item not found');
    if (room.playback.sourceId === target.id) return this.snapshot(room);

    room.playlist = room.playlist.map((item) => {
      if (item.id === target.id) return { ...item, status: 'playing' as const };
      if (item.id === room.playback.sourceId) return { ...item, status: 'played' as const };
      return item;
    });
    const selected = room.playlist.find((item) => item.id === target.id)!;
    this.playbackService.applySource(room, selected, user.userId);
    const systemMessage = this.chatService.appendSystemMessage(
      room,
      'videoChanged',
      `Video changed to ${selected.title}.`,
      { title: selected.title },
    );
    this.roomService.saveRoom(room);
    this.emitCurrentChanged(room);
    this.chatService.broadcastMessage(room.roomCode, systemMessage);
    return this.snapshot(room);
  }

  reorder(roomCode: string, user: GuestUser, itemIds: string[]): PlaylistSnapshot {
    const room = this.roomService.getActiveRoom(roomCode);
    this.roomService.requireMember(room, user.userId);
    this.roomService.requireHost(room, user.userId);
    const existingIds = new Set(room.playlist.map((item) => item.id));
    const requestedIds = new Set(itemIds);
    if (
      itemIds.length !== room.playlist.length ||
      requestedIds.size !== itemIds.length ||
      !itemIds.every((id) => existingIds.has(id))
    ) {
      throw new AppError('PLAYLIST_ORDER_INVALID', 'Reorder list must contain every playlist item exactly once');
    }
    const orderById = new Map(itemIds.map((id, index) => [id, index + 1]));
    room.playlist = room.playlist
      .map((item) => ({ ...item, order: orderById.get(item.id) ?? item.order }))
      .sort((a, b) => a.order - b.order);
    room.updatedAt = nowMs();
    this.roomService.saveRoom(room);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playlistReordered, {
      roomCode: room.roomCode,
      playlist: room.playlist.map((item) => ({ ...item })),
    });
    return this.snapshot(room);
  }
}
