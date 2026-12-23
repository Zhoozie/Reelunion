import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { requireRequestUser } from '../../plugins/auth.js';
import type { PlaybackService } from './playback.service.js';

const roomParamsSchema = z.object({
  roomCode: z.string().trim().min(1),
});

export interface PlaybackRouteDeps {
  playbackService: PlaybackService;
  authHook: preHandlerHookHandler;
}

export function registerPlaybackRoutes(app: FastifyInstance, deps: PlaybackRouteDeps): void {
  const { playbackService, authHook } = deps;

  app.get('/api/rooms/:roomCode/playback', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    return playbackService.getPlayback(roomCode, user);
  });
}
