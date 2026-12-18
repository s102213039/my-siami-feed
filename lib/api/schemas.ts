import { z } from 'zod';

export const commentListQuerySchema = z.object({
  postId: z.string().min(1),
  offset: z.string().nullable(),
});

export const commentPostSchema = z.object({
  postId: z.string().optional(),
  authorName: z.string().optional(),
  body: z.string().optional(),
}).strict();

export const cronQuerySchema = z.object({
  dryRun: z.enum(['1']).nullable(),
}).transform((query) => ({
  dryRun: query.dryRun === '1',
}));

export const marketQuoteQuerySchema = z.object({
  refresh: z.enum(['1']).optional(),
}).strict();
