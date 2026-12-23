import { z } from 'zod';

export const createGuestSchema = z.object({
  nickname: z.string().trim().min(1).max(20).optional(),
  avatar: z.string().trim().min(1).max(2).optional(),
});

export const updateMeSchema = z
  .object({
    nickname: z.string().trim().min(1).max(20).optional(),
    avatar: z.string().trim().min(1).max(2).optional(),
  })
  .refine((value) => value.nickname !== undefined || value.avatar !== undefined, {
    message: 'At least one field is required',
  });

export type CreateGuestInput = z.infer<typeof createGuestSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
