import type { Socket } from 'socket.io';
import type { ChatService } from '../../modules/chat/chat.service.js';
import {
  chatHistoryRequestSchema,
  chatSendSchema,
} from '../../modules/chat/chat.schema.js';
import { SOCKET_EVENTS } from '../events.js';
import { getSocketUser } from '../socket.auth.js';
import { serializeSocketError } from './utils.js';

type Ack = (response: unknown) => void;

export interface ChatHandlerDeps {
  chatService: ChatService;
}

export function registerChatHandlers(socket: Socket, deps: ChatHandlerDeps): void {
  const { chatService } = deps;

  socket.on(SOCKET_EVENTS.chatSend, (payload: unknown, ack?: unknown) => {
    const reply = typeof ack === 'function' ? (ack as Ack) : undefined;
    try {
      const user = getSocketUser(socket);
      const input = chatSendSchema.parse(payload);
      const message = chatService.sendMessage(input.roomCode, user, {
        content: input.content,
        clientMessageId: input.clientMessageId,
      });
      reply?.({ ok: true, message });
    } catch (error) {
      const errorPayload = serializeSocketError(error);
      socket.emit(SOCKET_EVENTS.chatError, errorPayload);
      reply?.({ ok: false, error: errorPayload });
    }
  });

  socket.on(SOCKET_EVENTS.chatHistoryRequest, (payload: unknown, ack?: unknown) => {
    const reply = typeof ack === 'function' ? (ack as Ack) : undefined;
    try {
      const user = getSocketUser(socket);
      const input = chatHistoryRequestSchema.parse(payload);
      const result = chatService.getHistory(input.roomCode, user, {
        beforeSequence: input.beforeSequence,
        limit: input.limit,
      });
      const response = {
        roomCode: input.roomCode.trim().toUpperCase(),
        ...result,
      };
      socket.emit(SOCKET_EVENTS.chatHistory, response);
      reply?.({ ok: true, ...response });
    } catch (error) {
      const errorPayload = serializeSocketError(error);
      socket.emit(SOCKET_EVENTS.chatError, errorPayload);
      reply?.({ ok: false, error: errorPayload });
    }
  });
}
