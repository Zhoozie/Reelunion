import type { Socket } from 'socket.io';
import { z } from 'zod';
import type { PresenceService } from '../../modules/presence/presence.service.js';
import { SOCKET_EVENTS } from '../events.js';
import { getSocketUser } from '../socket.auth.js';
import { serializeSocketError } from './utils.js';

const roomRejoinSchema = z.object({
  roomCode: z.string().trim().min(1),
});

export interface RoomHandlerDeps {
  presenceService: PresenceService;
}

export function registerRoomHandlers(socket: Socket, deps: RoomHandlerDeps): void {
  socket.on(SOCKET_EVENTS.roomRejoin, (payload: unknown) => {
    try {
      const user = getSocketUser(socket);
      const { roomCode } = roomRejoinSchema.parse(payload);
      deps.presenceService.attachSocket(socket.id, user, roomCode);
    } catch (error) {
      socket.emit(SOCKET_EVENTS.roomError, serializeSocketError(error));
    }
  });
}
