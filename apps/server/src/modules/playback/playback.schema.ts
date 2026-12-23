import { z } from 'zod';

const playbackBaseSchema = z.object({
  roomCode: z.string().trim().min(1),
  expectedVersion: z.number().int().min(0).optional(),
});

export const playbackPlaySchema = playbackBaseSchema.extend({
  currentTime: z.number().min(0).optional(),
  duration: z.number().positive().max(24 * 60 * 60).optional(),
  playbackRate: z.number().min(0.25).max(4).optional(),
});

export const playbackPauseSchema = playbackBaseSchema.extend({
  currentTime: z.number().min(0).optional(),
  duration: z.number().positive().max(24 * 60 * 60).optional(),
});

export const playbackSeekSchema = playbackBaseSchema.extend({
  currentTime: z.number().min(0),
  duration: z.number().positive().max(24 * 60 * 60).optional(),
});

export type PlaybackPlayInput = z.infer<typeof playbackPlaySchema>;
export type PlaybackPauseInput = z.infer<typeof playbackPauseSchema>;
export type PlaybackSeekInput = z.infer<typeof playbackSeekSchema>;
