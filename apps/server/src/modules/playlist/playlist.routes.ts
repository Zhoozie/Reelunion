import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { requireRequestUser } from '../../plugins/auth.js';
import {
  addPlaylistItemSchema,
  reorderPlaylistSchema,
  updatePlaylistItemSchema,
} from './playlist.schema.js';
import type { PlaylistService } from './playlist.service.js';

const roomParamsSchema = z.object({
  roomCode: z.string().trim().min(1),
});

const itemParamsSchema = z.object({
  roomCode: z.string().trim().min(1),
  itemId: z.string().trim().min(1),
});

export interface PlaylistRouteDeps {
  playlistService: PlaylistService;
  authHook: preHandlerHookHandler;
}

export function registerPlaylistRoutes(app: FastifyInstance, deps: PlaylistRouteDeps): void {
  const { playlistService, authHook } = deps;

  app.get('/api/rooms/:roomCode/playlist', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    return playlistService.getPlaylist(roomCode, user);
  });

  app.post('/api/rooms/:roomCode/playlist', { preHandler: authHook }, async (request, reply) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    const input = addPlaylistItemSchema.parse(request.body ?? {});
    const result = playlistService.addItem(roomCode, user, input);
    return reply.code(201).send(result);
  });

  app.post('/api/rooms/:roomCode/playlist/reorder', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode } = roomParamsSchema.parse(request.params);
    const input = reorderPlaylistSchema.parse(request.body ?? {});
    return playlistService.reorder(roomCode, user, input.itemIds);
  });

  app.post('/api/rooms/:roomCode/playlist/:itemId/select', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode, itemId } = itemParamsSchema.parse(request.params);
    return playlistService.selectItem(roomCode, user, itemId);
  });

  app.patch('/api/rooms/:roomCode/playlist/:itemId', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode, itemId } = itemParamsSchema.parse(request.params);
    const input = updatePlaylistItemSchema.parse(request.body ?? {});
    return playlistService.updateItem(roomCode, user, itemId, input);
  });

  app.delete('/api/rooms/:roomCode/playlist/:itemId', { preHandler: authHook }, async (request) => {
    const user = requireRequestUser(request);
    const { roomCode, itemId } = itemParamsSchema.parse(request.params);
    return playlistService.removeItem(roomCode, user, itemId);
  });
}
