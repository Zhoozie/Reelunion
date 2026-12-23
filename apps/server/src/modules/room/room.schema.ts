import { z } from 'zod';

export const createRoomSchema = z.object({
  roomName: z.string().trim().min(1).max(30).default('My Movie Night'),
  maxMembers: z.number().int().min(2).max(5).default(5),
  isPrivate: z.boolean().default(true),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
