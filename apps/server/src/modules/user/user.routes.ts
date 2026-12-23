import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { requireRequestUser } from '../../plugins/auth.js';
import type { RoomService } from '../room/room.service.js';
import { createGuestSchema, updateMeSchema } from './user.schema.js';
import type { UserService } from './user.service.js';

export interface UserRouteDeps {
  userService: UserService;
  roomService: RoomService;
  authHook: preHandlerHookHandler;
}

export function registerUserRoutes(app: FastifyInstance, deps: UserRouteDeps): void {
  const { userService, roomService, authHook } = deps;

  app.post('/api/users/guest', async (request, reply) => {
    const input = createGuestSchema.parse(request.body ?? {});
    const session = userService.createGuest(input);
    return reply.code(201).send(session);
  });

  app.get('/api/users/me', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    return { user: userService.getMe(user.userId) };
  });

  app.patch('/api/users/me', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const input = updateMeSchema.parse(request.body ?? {});
    const updated = userService.updateMe(user.userId, input);
    roomService.syncUserProfile(updated);
    return { user: updated };
  });
}
