import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { requireRequestUser } from '../../plugins/auth.js';
import type { PresenceService } from '../presence/presence.service.js';
import { createRoomSchema } from './room.schema.js';
import type { RoomService } from './room.service.js';

const roomParamsSchema = z.object({
  roomCode: z.string().trim().min(1),
});

export interface RoomRouteDeps {
  roomService: RoomService;
  presenceService: PresenceService;
  authHook: preHandlerHookHandler;
}

export function registerRoomRoutes(app: FastifyInstance, deps: RoomRouteDeps): void {
  const { roomService, presenceService, authHook } = deps;

  app.post('/api/rooms', { preHandler: authHook }, async (request, reply) => {
    const user = requireRequestUser(request);
    const input = createRoomSchema.parse(request.body ?? {});
    const room = roomService.createRoom(user, input);
    return reply.code(201).send(roomService.toRoomWithMessages(room));
  });

  app.get('/api/rooms/:roomCode', { preHandler: authHook }, async (request) => {
    const { roomCode } = roomParamsSchema.parse(request.params);
    const room = roomService.getActiveRoom(roomCode);
    return roomService.toRoomWithMessages(room);
  });

  app.post('/api/rooms/:roomCode/join', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    const result = roomService.joinRoom(roomCode, user);
    return {
      room: roomService.toRoomWithMessages(result.room),
      alreadyMember: result.alreadyMember,
    };
  });

  app.post('/api/rooms/:roomCode/leave', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    const result = roomService.leaveRoom(roomCode, user.userId);
    presenceService.detachUserFromRoom(roomCode.trim().toUpperCase(), user.userId);
    return result;
  });

  app.post('/api/rooms/:roomCode/close', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    return roomService.closeRoom(roomCode, user.userId);
  });
}
