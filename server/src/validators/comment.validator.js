import { z } from 'zod';

export const createCommentSchema = z.object({
  message: z
    .string({ error: 'Message is required' })
    .trim()
    .min(1, 'Message is required')
    .max(500, 'Message cannot exceed 500 characters'),
});
