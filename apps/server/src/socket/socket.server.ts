import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import { Server } from 'socket.io';
import type { ServerConfig } from '../config/env.js';
import type { ChatService } from '../modules/chat/chat.service.js';
import type { PlaybackService } from '../modules/playback/playback.service.js';
import type { PresenceService } from '../modules/presence/presence.service.js';
import type { RoomService } from '../modules/room/room.service.js';
import type { UserService } from '../modules/user/user.service.js';
import { SOCKET_EVENTS } from './events.js';
import { registerChatHandlers } from './handlers/chat.handler.js';
import { registerPlaybackHandlers } from './handlers/playback.handler.js';
import { registerPresenceHandlers } from './handlers/presence.handler.js';
import { registerRoomHandlers } from './handlers/room.handler.js';
import { createSocketAuthMiddleware, getSocketUserOrNull } from './socket.auth.js';

export interface SocketHandlerDeps {
  userService: UserService;
  roomService: RoomService;
  playbackService: PlaybackService;
  chatService: ChatService;
  presenceService: PresenceService;
  logger?: FastifyBaseLogger;
}

export function createSocketIo(app: FastifyInstance, config: ServerConfig): Server {
  const origin = config.corsOrigins.includes('*') ? true : config.corsOrigins;
  return new Server(app.server, {
    cors: {
      origin,
      credentials: true,
    },
  });
}

export function registerSocketHandlers(io: Server, deps: SocketHandlerDeps): void {
  io.use(createSocketAuthMiddleware(deps.userService));

  io.on('connection', (socket) => {
    const user = getSocketUserOrNull(socket);
    deps.logger?.info({ socketId: socket.id, userId: user?.userId }, 'Socket connected');
    if (user) {
      socket.emit(SOCKET_EVENTS.connectionConnected, {
        socketId: socket.id,
        user: { userId: user.userId, nickname: user.nickname, avatar: user.avatar },
      });
    }

    registerRoomHandlers(socket, { presenceService: deps.presenceService });
    registerPlaybackHandlers(socket, { playbackService: deps.playbackService });
    registerChatHandlers(socket, { chatService: deps.chatService });
    registerPresenceHandlers(socket, deps.presenceService);

    socket.on('disconnect', (reason) => {
      deps.logger?.info({ socketId: socket.id, reason }, 'Socket disconnected');
    });
  });
}
