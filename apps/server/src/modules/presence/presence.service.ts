import type { ServerConfig } from '../../config/env.js';
import type { Realtime } from '../../realtime/realtime.js';
import { SOCKET_EVENTS } from '../../socket/events.js';
import type { GuestUser, RoomMember } from '../../types/domain.js';
import type { ChatService } from '../chat/chat.service.js';
import type { PlaybackService } from '../playback/playback.service.js';
import type { RoomService } from '../room/room.service.js';

interface AttachResult {
  roomCode: string;
  member: RoomMember;
}

/**
 * Presence 与连接恢复：
 * - 区分 userId 与 socketId，支持多标签页与刷新重连
 * - 断线后不立即删除成员，先标记 disconnected 并广播，超过宽限期才真正离开房间
 */
export class PresenceService {
  private readonly socketRooms = new Map<string, Set<string>>();
  private readonly socketUsers = new Map<string, string>();
  private readonly roomUserSockets = new Map<string, Map<string, Set<string>>>();
  private readonly disconnectTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly config: ServerConfig,
    private readonly roomService: RoomService,
    private readonly chatService: ChatService,
    private readonly playbackService: PlaybackService,
    private readonly realtime: Realtime,
  ) {}

  private timerKey(roomCode: string, userId: string): string {
    return `${roomCode}:${userId}`;
  }

  private addSocket(socketId: string, roomCode: string, userId: string): void {
    this.socketUsers.set(socketId, userId);
    const rooms = this.socketRooms.get(socketId) ?? new Set<string>();
    rooms.add(roomCode);
    this.socketRooms.set(socketId, rooms);

    const userMap = this.roomUserSockets.get(roomCode) ?? new Map<string, Set<string>>();
    const sockets = userMap.get(userId) ?? new Set<string>();
    sockets.add(socketId);
    userMap.set(userId, sockets);
    this.roomUserSockets.set(roomCode, userMap);
  }

  private removeSocketFromTracking(socketId: string, roomCode: string): string | undefined {
    const userId = this.socketUsers.get(socketId);
    const rooms = this.socketRooms.get(socketId);
    rooms?.delete(roomCode);
    if (rooms && rooms.size === 0) {
      this.socketRooms.delete(socketId);
      this.socketUsers.delete(socketId);
    }
    if (!userId) return undefined;
    const userMap = this.roomUserSockets.get(roomCode);
    const sockets = userMap?.get(userId);
    sockets?.delete(socketId);
    if (sockets && sockets.size === 0) userMap?.delete(userId);
    if (userMap && userMap.size === 0) this.roomUserSockets.delete(roomCode);
    return userId;
  }

  private hasOtherSockets(roomCode: string, userId: string): boolean {
    const sockets = this.roomUserSockets.get(roomCode)?.get(userId);
    return Boolean(sockets && sockets.size > 0);
  }

  private clearTimer(roomCode: string, userId: string): void {
    const key = this.timerKey(roomCode, userId);
    const timer = this.disconnectTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(key);
    }
  }

  /** 成员通过 Socket 加入/重连房间：恢复在线状态、下发房间快照/播放同步/聊天历史 */
  attachSocket(socketId: string, user: GuestUser, roomCodeInput: string): AttachResult {
    const room = this.roomService.getActiveRoom(roomCodeInput);
    const existing = this.roomService.requireMember(room, user.userId);
    const roomCode = room.roomCode;
    const wasDisconnected = existing.status !== 'online';

    this.clearTimer(roomCode, user.userId);
    this.addSocket(socketId, roomCode, user.userId);
    this.realtime.joinSocketToRoom(socketId, roomCode);

    const member = this.roomService.updateMemberStatus(roomCode, user.userId, 'online') ?? existing;

    this.realtime.emitToSocket(socketId, SOCKET_EVENTS.roomStateSync, {
      room: this.roomService.toRoomState(room),
      member: { ...member },
    });
    this.playbackService.syncToSocket(room, socketId);
    const history = this.chatService.getHistory(roomCode, user, {});
    this.realtime.emitToSocket(socketId, SOCKET_EVENTS.chatHistory, {
      roomCode,
      messages: history.messages,
      hasMore: history.hasMore,
    });
    if (wasDisconnected) {
      this.realtime.emitToSocket(socketId, SOCKET_EVENTS.connectionReconnected, {
        roomCode,
        user: { userId: user.userId, nickname: user.nickname, avatar: user.avatar },
      });
    }
    return { roomCode, member };
  }

  /** Socket 断开：标记 disconnected；宽限期结束后若仍未重连才移出房间 */
  handleSocketDisconnect(socketId: string): void {
    const rooms = [...(this.socketRooms.get(socketId) ?? [])];
    for (const roomCode of rooms) {
      const userId = this.removeSocketFromTracking(socketId, roomCode);
      if (!userId) continue;
      if (this.hasOtherSockets(roomCode, userId)) continue;
      this.clearTimer(roomCode, userId);
      try {
        const room = this.roomService.getActiveRoom(roomCode);
        const member = room.members.find((item) => item.userId === userId);
        if (!member) continue;
        this.roomService.updateMemberStatus(roomCode, userId, 'disconnected');
        const timer = setTimeout(() => {
          this.disconnectTimers.delete(this.timerKey(roomCode, userId));
          if (this.hasOtherSockets(roomCode, userId)) return;
          try {
            this.roomService.leaveRoom(roomCode, userId);
          } catch {
            // 房间可能已关闭或过期，忽略
          }
        }, this.config.disconnectGraceMs);
        timer.unref?.();
        this.disconnectTimers.set(this.timerKey(roomCode, userId), timer);
      } catch {
        // 房间已关闭或过期
      }
    }
  }

  /** REST 离开房间后，将该用户在当前房间的 Socket 从广播频道移除 */
  detachUserFromRoom(roomCode: string, userId: string): void {
    this.clearTimer(roomCode, userId);
    const userMap = this.roomUserSockets.get(roomCode);
    const sockets = userMap?.get(userId);
    if (!sockets) return;
    for (const socketId of [...sockets]) {
      this.realtime.leaveSocketFromRoom(socketId, roomCode);
      this.removeSocketFromTracking(socketId, roomCode);
    }
  }

  /** 房间关闭 / 自动清理时清理所有连接与断线定时器 */
  handleRoomClosed(roomCode: string): void {
    const prefix = `${roomCode}:`;
    for (const [key, timer] of this.disconnectTimers) {
      if (key.startsWith(prefix)) {
        clearTimeout(timer);
        this.disconnectTimers.delete(key);
      }
    }
    const userMap = this.roomUserSockets.get(roomCode);
    if (userMap) {
      for (const sockets of [...userMap.values()]) {
        for (const socketId of [...sockets]) {
          this.removeSocketFromTracking(socketId, roomCode);
        }
      }
      this.roomUserSockets.delete(roomCode);
    }
    this.realtime.detachAllFromRoom(roomCode);
  }

  clearAllTimers(): void {
    for (const timer of this.disconnectTimers.values()) clearTimeout(timer);
    this.disconnectTimers.clear();
  }
}
