import { z } from 'zod';

export const chatSendSchema = z.object({
  roomCode: z.string().trim().min(1),
  content: z.string().min(1),
  clientMessageId: z.string().trim().min(1).max(100).optional(),
  type: z.enum(['text', 'emoji']).optional(),
});

export const chatHistoryRequestSchema = z.object({
  roomCode: z.string().trim().min(1),
  beforeSequence: z.number().int().positive().optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export type ChatSendInput = z.infer<typeof chatSendSchema>;
export type ChatHistoryRequestInput = z.infer<typeof chatHistoryRequestSchema>;
