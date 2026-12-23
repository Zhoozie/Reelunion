import type { ServerConfig } from '../../config/env.js';
import type { Realtime } from '../../realtime/realtime.js';
import { SOCKET_EVENTS } from '../../socket/events.js';
import type { RoomStore } from '../../stores/room.store.js';
import type {
  ChatMessage,
  ChatSystemEventType,
  GuestUser,
  Room,
} from '../../types/domain.js';
import { AppError } from '../../utils/errors.js';
import { createId } from '../../utils/id.js';
import { detectMessageType, normalizeMessageContent } from '../../utils/source.js';
import { nowMs } from '../../utils/time.js';
import { isValidRoomCode, normalizeRoomCode } from '../../utils/generate-room-code.js';

export interface ChatHistoryResult {
  messages: ChatMessage[];
  hasMore: boolean;
}

export class ChatService {
  constructor(
    private readonly config: ServerConfig,
    private readonly roomStore: RoomStore,
    private readonly realtime: Realtime,
  ) {}

  private requireActiveRoom(roomCode: string): Room {
    const normalized = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(normalized)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid room code');
    }
    if (this.roomStore.isClosed(normalized)) {
      throw new AppError('ROOM_CLOSED', 'This room has ended.');
    }
    const room = this.roomStore.get(normalized);
    if (!room) throw new AppError('ROOM_NOT_FOUND', 'Room not found');
    const now = nowMs();
    if (
      (room.emptySince !== null && now - room.emptySince > this.config.roomEmptyTtlMs) ||
      now - room.createdAt > this.config.roomMaxLifetimeMs
    ) {
      throw new AppError('ROOM_CLOSED', 'This room has ended.');
    }
    return room;
  }

  private requireMember(room: Room, userId: string): void {
    if (!room.members.some((member) => member.userId === userId)) {
      throw new AppError('NOT_A_MEMBER', 'You are not a member of this room');
    }
  }

  private nextSequence(room: Room): number {
    return room.messages.reduce((max, message) => Math.max(max, message.sequence), 0) + 1;
  }

  /** 由服务端事件生成系统消息；普通用户无法通过 chat:send 伪造系统消息 */
  appendSystemMessage(
    room: Room,
    eventType: ChatSystemEventType,
    content: string,
    eventData: Record<string, string | number> = {},
  ): ChatMessage {
    const message: ChatMessage = {
      id: createId('msg'),
      roomId: room.roomId,
      senderId: 'system',
      senderName: 'System',
      type: 'system',
      content,
      createdAt: nowMs(),
      sequence: this.nextSequence(room),
      metadata: { eventType, eventData },
    };
    room.messages.push(message);
    room.updatedAt = message.createdAt;
    return message;
  }

  broadcastMessage(roomCode: string, message: ChatMessage): void {
    this.realtime.emitToRoom(roomCode, SOCKET_EVENTS.chatMessage, {
      roomCode,
      message,
    });
  }

  sendMessage(roomCodeInput: string, user: GuestUser, input: { content: string; clientMessageId?: string }): ChatMessage {
    const room = this.requireActiveRoom(roomCodeInput);
    this.requireMember(room, user.userId);

    const content = normalizeMessageContent(input.content);
    if (!content) {
      throw new AppError('MESSAGE_INVALID', 'Message cannot be empty');
    }
    if (Array.from(content).length > this.config.chatMessageMaxLength) {
      throw new AppError(
        'MESSAGE_TOO_LONG',
        `Message must be at most ${this.config.chatMessageMaxLength} characters`,
      );
    }

    const clientMessageId = input.clientMessageId?.trim() || undefined;
    if (clientMessageId) {
      const existing = room.messages.find(
        (message) =>
          message.clientMessageId === clientMessageId && message.senderId === user.userId,
      );
      if (existing) return existing;
    }

    const message: ChatMessage = {
      id: createId('msg'),
      roomId: room.roomId,
      senderId: user.userId,
      senderName: user.nickname,
      senderAvatar: user.avatar,
      type: detectMessageType(content),
      content,
      createdAt: nowMs(),
      sequence: this.nextSequence(room),
      clientMessageId,
    };
    room.messages.push(message);
    room.updatedAt = message.createdAt;
    this.roomStore.save(room);
    this.broadcastMessage(room.roomCode, message);
    return message;
  }

  getHistory(
    roomCodeInput: string,
    user: GuestUser,
    input: { beforeSequence?: number; limit?: number } = {},
  ): ChatHistoryResult {
    const room = this.requireActiveRoom(roomCodeInput);
    this.requireMember(room, user.userId);

    const limit = Math.min(
      Math.max(input.limit ?? this.config.chatHistoryDefaultLimit, 1),
      this.config.chatHistoryMaxLimit,
    );
    const candidates = input.beforeSequence
      ? room.messages.filter((message) => message.sequence < input.beforeSequence!)
      : room.messages;
    const sorted = [...candidates].sort((a, b) => a.sequence - b.sequence);
    const messages = sorted.slice(-limit);
    return { messages, hasMore: sorted.length > messages.length };
  }
}
