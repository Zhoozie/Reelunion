import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { requireRequestUser } from '../../plugins/auth.js';
import type { MemberService } from './member.service.js';

const roomParamsSchema = z.object({
  roomCode: z.string().trim().min(1),
});

export interface MemberRouteDeps {
  memberService: MemberService;
  authHook: preHandlerHookHandler;
}

export function registerMemberRoutes(app: FastifyInstance, deps: MemberRouteDeps): void {
  const { memberService, authHook } = deps;

  app.get('/api/rooms/:roomCode/members', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    return memberService.getMembers(roomCode, user);
  });
}
