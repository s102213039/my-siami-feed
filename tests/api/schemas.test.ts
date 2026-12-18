import { describe, expect, it } from 'vitest';
import {
  commentListQuerySchema,
  commentPostSchema,
  cronQuerySchema,
  marketQuoteQuerySchema,
} from '@/lib/api/schemas';

describe('API zod schemas', () => {
  it('accepts comment queries and rejects the wrong body shape', () => {
    expect(commentListQuerySchema.safeParse({ postId: 'abc', offset: null }).success).toBe(true);
    expect(commentListQuerySchema.safeParse({ postId: null, offset: null }).success).toBe(false);
    expect(commentPostSchema.safeParse({ postId: 'abc', body: '你好' }).success).toBe(true);
    expect(commentPostSchema.safeParse(null).success).toBe(false);
    expect(commentPostSchema.safeParse({ body: 12 }).success).toBe(false);
  });

  it('treats only dryRun=1 as a dry run and rejects extra quote params', () => {
    expect(cronQuerySchema.parse({ dryRun: '1' }).dryRun).toBe(true);
    expect(cronQuerySchema.parse({ dryRun: null }).dryRun).toBe(false);
    expect(cronQuerySchema.safeParse({ dryRun: 'no' }).success).toBe(false);
    expect(marketQuoteQuerySchema.safeParse({}).success).toBe(true);
    expect(marketQuoteQuerySchema.safeParse({ refresh: '1' }).success).toBe(true);
    expect(marketQuoteQuerySchema.safeParse({ refresh: '0' }).success).toBe(false);
    expect(marketQuoteQuerySchema.safeParse({ debug: '1' }).success).toBe(false);
  });
});
