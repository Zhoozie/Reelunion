import { z } from 'zod';

export const addPlaylistItemSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  sourceUrl: z.string().trim().min(1).max(2048),
  duration: z.number().positive().max(24 * 60 * 60).optional(),
});

export const updatePlaylistItemSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    sourceUrl: z.string().trim().min(1).max(2048).optional(),
    duration: z.number().positive().max(24 * 60 * 60).optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.sourceUrl !== undefined ||
      value.duration !== undefined,
    { message: 'At least one field is required' },
  );

export const reorderPlaylistSchema = z.object({
  itemIds: z.array(z.string().trim().min(1)).min(1),
});

export type AddPlaylistItemInput = z.infer<typeof addPlaylistItemSchema>;
export type UpdatePlaylistItemInput = z.infer<typeof updatePlaylistItemSchema>;
export type ReorderPlaylistInput = z.infer<typeof reorderPlaylistSchema>;
