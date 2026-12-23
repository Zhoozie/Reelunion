import type { ServerConfig } from '../../config/env.js';
import type { Realtime } from '../../realtime/realtime.js';
import { SOCKET_EVENTS } from '../../socket/events.js';
import type { RoomStore } from '../../stores/room.store.js';
import type {
  GuestUser,
  MemberStatus,
  PlaybackState,
  Room,
  RoomAuditLogEntry,
  RoomCloseReason,
  RoomMember,
  RoomState,
} from '../../types/domain.js';
import { AppError } from '../../utils/errors.js';
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from '../../utils/generate-room-code.js';
import { createId } from '../../utils/id.js';
import { nowMs } from '../../utils/time.js';
import type { ChatService } from '../chat/chat.service.js';

export interface CreateRoomServiceInput {
  roomName: string;
  maxMembers: number;
  isPrivate: boolean;
}

export interface JoinRoomResult {
  room: Room;
  alreadyMember: boolean;
}

export interface LeaveRoomResult {
  closed: boolean;
  inactive: boolean;
  newHostId?: string;
  newHostNickname?: string;
}

export interface PresencePayload {
  roomCode: string;
  members: RoomMember[];
  onlineCount: number;
}

type RoomClosedListener = (roomCode: string, reason: RoomCloseReason) => void;

function createEmptyPlayback(): PlaybackState {
  return {
    sourceId: null,
    status: 'empty',
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    updatedAt: nowMs(),
    updatedBy: null,
    version: 0,
  };
}

export class RoomService {
  private readonly closedListeners: RoomClosedListener[] = [];

  constructor(
    private readonly config: ServerConfig,
    private readonly roomStore: RoomStore,
    private readonly chatService: ChatService,
    private readonly realtime: Realtime,
  ) {}

  onRoomClosed(listener: RoomClosedListener): void {
    this.closedListeners.push(listener);
  }

  private normalizeCode(roomCode: string): string {
    const normalized = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(normalized)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid room code');
    }
    return normalized;
  }

  /** 获取仍在运行的房间；若已过期会立即清理并返回 ROOM_CLOSED */
  getActiveRoom(roomCodeInput: string): Room {
    const roomCode = this.normalizeCode(roomCodeInput);
    if (this.roomStore.isClosed(roomCode)) {
      throw new AppError('ROOM_CLOSED', 'This room has ended.');
    }
    const room = this.roomStore.get(roomCode);
    if (!room) {
      throw new AppError('ROOM_NOT_FOUND', 'Room not found');
    }
    const now = nowMs();
    if (room.emptySince !== null && now - room.emptySince > this.config.roomEmptyTtlMs) {
      this.closeRoomInternal(room, 'empty-timeout');
      throw new AppError('ROOM_CLOSED', 'This room has ended.');
    }
    if (now - room.createdAt > this.config.roomMaxLifetimeMs) {
      this.closeRoomInternal(room, 'max-lifetime');
      throw new AppError('ROOM_CLOSED', 'This room has ended.');
    }
    return room;
  }

  requireMember(room: Room, userId: string): RoomMember {
    const member = room.members.find((item) => item.userId === userId);
    if (!member) {
      throw new AppError('NOT_A_MEMBER', 'You are not a member of this room');
    }
    return member;
  }

  requireHost(room: Room, userId: string): void {
    if (room.hostId !== userId) {
      throw new AppError('FORBIDDEN', 'Only the host can perform this action');
    }
  }

  saveRoom(room: Room): Room {
    return this.roomStore.save(room);
  }

  toRoomState(room: Room): RoomState {
    const { messages: _messages, ...state } = room;
    return {
      ...state,
      members: room.members.map((member) => ({ ...member })),
      playlist: room.playlist.map((item) => ({ ...item })),
      playback: { ...room.playback },
    };
  }

  toRoomWithMessages(room: Room, limit = 100): Room {
    return {
      ...this.toRoomState(room),
      messages: room.messages.slice(-limit).map((message) => ({ ...message })),
    };
  }

  getPresencePayload(room: Room): PresencePayload {
    return {
      roomCode: room.roomCode,
      members: room.members.map((member) => ({ ...member })),
      onlineCount: room.members.filter((member) => member.status === 'online').length,
    };
  }

  private emitPresence(room: Room): void {
    this.realtime.emitToRoom(
      room.roomCode,
      SOCKET_EVENTS.roomPresence,
      this.getPresencePayload(room),
    );
  }

  createRoom(host: GuestUser, input: CreateRoomServiceInput): Room {
    const now = nowMs();
    const roomCode = generateRoomCode(
      (code) => this.roomStore.has(code) || this.roomStore.isClosed(code),
    );
    const hostMember: RoomMember = {
      userId: host.userId,
      nickname: host.nickname,
      avatar: host.avatar,
      role: 'host',
      status: 'online',
      joinedAt: now,
      lastSeenAt: now,
    };
    const room: Room = {
      roomId: createId('room'),
      roomCode,
      roomName: input.roomName,
      hostId: host.userId,
      status: 'waiting',
      maxMembers: input.maxMembers,
      isPrivate: input.isPrivate,
      members: [hostMember],
      playlist: [],
      playback: createEmptyPlayback(),
      messages: [],
      createdAt: now,
      updatedAt: now,
      emptySince: null,
    };
    return this.roomStore.save(room);
  }

  joinRoom(roomCodeInput: string, user: GuestUser): JoinRoomResult {
    const room = this.getActiveRoom(roomCodeInput);
    const now = nowMs();
    const existing = room.members.find((member) => member.userId === user.userId);
    if (existing) {
      existing.nickname = user.nickname;
      existing.avatar = user.avatar;
      existing.status = 'online';
      existing.lastSeenAt = now;
      room.emptySince = null;
      room.updatedAt = now;
      this.roomStore.save(room);
      this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomMemberUpdated, {
        roomCode: room.roomCode,
        member: { ...existing },
        members: room.members,
      });
      this.emitPresence(room);
      return { room, alreadyMember: true };
    }

    if (room.members.length >= room.maxMembers) {
      throw new AppError('ROOM_FULL', 'Room is full');
    }

    const wasEmpty = room.members.length === 0;
    const previousHostId = room.hostId;
    const hasHost = room.members.some(
      (member) => member.role === 'host' && member.userId === room.hostId,
    );
    const member: RoomMember = {
      userId: user.userId,
      nickname: user.nickname,
      avatar: user.avatar,
      role: wasEmpty && !hasHost ? 'host' : 'member',
      status: 'online',
      joinedAt: now,
      lastSeenAt: now,
    };
    room.members.push(member);
    if (wasEmpty) {
      room.emptySince = null;
      room.status = 'waiting';
      if (member.role === 'host') room.hostId = member.userId;
    }
    room.updatedAt = now;

    const messages = [
      this.chatService.appendSystemMessage(
        room,
        'memberJoined',
        `${member.nickname} joined the room.`,
        { name: member.nickname },
      ),
    ];
    if (wasEmpty && member.role === 'host' && previousHostId !== member.userId) {
      messages.push(
        this.chatService.appendSystemMessage(
          room,
          'hostChanged',
          `${member.nickname} is now the host.`,
          { name: member.nickname },
        ),
      );
    }

    this.roomStore.save(room);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomMemberJoined, {
      roomCode: room.roomCode,
      member: { ...member },
      members: room.members,
    });
    this.emitPresence(room);
    messages.forEach((message) => this.chatService.broadcastMessage(room.roomCode, message));
    return { room, alreadyMember: false };
  }

  leaveRoom(roomCodeInput: string, userId: string): LeaveRoomResult {
    const room = this.getActiveRoom(roomCodeInput);
    const leaving = room.members.find((member) => member.userId === userId);
    if (!leaving) {
      return { closed: false, inactive: false };
    }

    const now = nowMs();
    const wasHost = room.hostId === userId || leaving.role === 'host';
    room.members = room.members.filter((member) => member.userId !== userId);
    room.updatedAt = now;

    if (room.members.length > 0) {
      room.emptySince = null;
      let newHost: RoomMember | undefined;
      if (wasHost) {
        newHost = room.members[0];
        room.hostId = newHost.userId;
        room.members = room.members.map((member) => ({
          ...member,
          role: member.userId === newHost!.userId ? ('host' as const) : ('member' as const),
        }));
      } else {
        const hostExists = room.members.some(
          (member) => member.role === 'host' && member.userId === room.hostId,
        );
        if (!hostExists) {
          newHost = room.members[0];
          room.hostId = newHost.userId;
          room.members = room.members.map((member) => ({
            ...member,
            role: member.userId === newHost!.userId ? ('host' as const) : ('member' as const),
          }));
        }
      }

      const messages = [
        this.chatService.appendSystemMessage(
          room,
          'memberLeft',
          `${leaving.nickname} left the room.`,
          { name: leaving.nickname },
        ),
      ];
      if (newHost) {
        messages.push(
          this.chatService.appendSystemMessage(
            room,
            'hostChanged',
            `${newHost.nickname} is now the host.`,
            { name: newHost.nickname },
          ),
        );
      }

      this.roomStore.save(room);
      this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomMemberLeft, {
        roomCode: room.roomCode,
        userId,
        members: room.members,
      });
      this.emitPresence(room);
      messages.forEach((message) => this.chatService.broadcastMessage(room.roomCode, message));
      return {
        closed: false,
        inactive: false,
        newHostId: newHost?.userId,
        newHostNickname: newHost?.nickname,
      };
    }

    room.members = [];
    room.emptySince = now;
    room.status = 'waiting';
    room.playback = {
      ...room.playback,
      status: room.playback.sourceId ? 'paused' : 'empty',
      updatedAt: now,
      updatedBy: userId,
      version: room.playback.version + 1,
    };
    const message = this.chatService.appendSystemMessage(
      room,
      'memberLeft',
      `${leaving.nickname} left the room.`,
      { name: leaving.nickname },
    );
    this.roomStore.save(room);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomMemberLeft, {
      roomCode: room.roomCode,
      userId,
      members: [],
    });
    this.emitPresence(room);
    const currentItem = room.playback.sourceId
      ? room.playlist.find((item) => item.id === room.playback.sourceId) ?? null
      : null;
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.playbackState, {
      roomCode: room.roomCode,
      playback: { ...room.playback },
      currentItem: currentItem ? { ...currentItem } : null,
    });
    this.chatService.broadcastMessage(room.roomCode, message);
    return { closed: false, inactive: true };
  }

  closeRoom(roomCodeInput: string, userId: string): { closed: true } {
    const room = this.getActiveRoom(roomCodeInput);
    this.requireHost(room, userId);
    this.closeRoomInternal(room, 'host-closed');
    return { closed: true };
  }

  private closeRoomInternal(room: Room, reason: RoomCloseReason): void {
    if (room.status === 'closed') return;
    const now = nowMs();
    room.status = 'closed';
    room.updatedAt = now;
    const audit: RoomAuditLogEntry = {
      roomId: room.roomId,
      roomCode: room.roomCode,
      hostId: room.hostId,
      createdAt: room.createdAt,
      closedAt: now,
      reason,
    };
    this.roomStore.markClosed(audit);
    this.roomStore.delete(room.roomCode);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomClosed, {
      roomCode: room.roomCode,
      reason,
    });
    this.closedListeners.forEach((listener) => listener(room.roomCode, reason));
  }

  /** 定时清理：所有成员离开后超过 30 分钟，或房间超过 24 小时最长生命周期 */
  sweepRooms(now = nowMs()): string[] {
    const closedCodes: string[] = [];
    for (const room of this.roomStore.list()) {
      if (room.emptySince !== null && now - room.emptySince > this.config.roomEmptyTtlMs) {
        closedCodes.push(room.roomCode);
        this.closeRoomInternal(room, 'empty-timeout');
      } else if (now - room.createdAt > this.config.roomMaxLifetimeMs) {
        closedCodes.push(room.roomCode);
        this.closeRoomInternal(room, 'max-lifetime');
      }
    }
    return closedCodes;
  }

  /** 更新成员在线状态并广播 presence / member:updated */
  updateMemberStatus(
    roomCode: string,
    userId: string,
    status: MemberStatus,
  ): RoomMember | null {
    const room = this.roomStore.get(normalizeRoomCode(roomCode));
    if (!room) return null;
    const member = room.members.find((item) => item.userId === userId);
    if (!member) return null;
    member.status = status;
    member.lastSeenAt = nowMs();
    room.updatedAt = member.lastSeenAt;
    this.roomStore.save(room);
    this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomMemberUpdated, {
      roomCode: room.roomCode,
      member: { ...member },
      members: room.members,
    });
    this.emitPresence(room);
    return member;
  }

  /** 用户修改昵称/头像后同步更新所在房间的成员资料 */
  syncUserProfile(user: GuestUser): number {
    let updatedCount = 0;
    const now = nowMs();
    for (const room of this.roomStore.list()) {
      const member = room.members.find((item) => item.userId === user.userId);
      if (!member) continue;
      member.nickname = user.nickname;
      member.avatar = user.avatar;
      member.lastSeenAt = now;
      room.updatedAt = now;
      this.roomStore.save(room);
      this.realtime.emitToRoom(room.roomCode, SOCKET_EVENTS.roomMemberUpdated, {
        roomCode: room.roomCode,
        member: { ...member },
        members: room.members,
      });
      this.emitPresence(room);
      updatedCount += 1;
    }
    return updatedCount;
  }
}
