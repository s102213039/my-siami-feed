import { commentListQuerySchema, commentPostSchema } from '@/lib/api/schemas';
import { clientAddress } from '@/lib/http/clientAddress';
import { apiError, privateJson } from '@/lib/http/jsonResponse';
import { fetchMarketQuote, generateCommentReply } from '@/lib/ai/commentReply';
import { COMMENT_PAGE_SIZE, readCommentOffset } from '@/lib/comments/paging';
import { COMMENT_POST_LIMIT } from '@/lib/comments/rateLimit';
import { allowRateLimit } from '@/lib/comments/sharedRateLimit';
import { isComment, formatPostRow } from '@/lib/posts/rows';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { cleanText } from '@/lib/text/cleanText';
import { isUuid } from '@/lib/text/isUuid';
import type { Post } from '@/lib/types';

// New comments show up immediately. Do not cache either method.
export const dynamic = 'force-dynamic';

async function generateReply(post: Post, comment: string) {
  const marketQuote = await fetchMarketQuote(comment).catch((error) => {
    console.error('Market quote lookup failed:', error);
    return undefined;
  });

  return generateCommentReply({ post, comment, marketQuote });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsedQuery = commentListQuerySchema.safeParse({
    postId: searchParams.get('postId'),
    offset: searchParams.get('offset'),
  });
  if (!parsedQuery.success) {
    return apiError('GET /api/comments', 'VALIDATION', 'postId is required', 400);
  }

  const postId = cleanText(parsedQuery.data.postId, 80);

  if (!isUuid(postId)) {
    return apiError('GET /api/comments', 'VALIDATION', 'postId is required', 400);
  }

  const offset = readCommentOffset(parsedQuery.data.offset);
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('comments')
    .select('id,post_id,author_name,body,ai_reply,created_at')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .range(offset, offset + COMMENT_PAGE_SIZE);

  if (error) {
    return apiError('GET /api/comments', 'COMMENT_LIST_FAILED', 'Failed to load comments', 500, {
      detail: error,
    });
  }

  const rows = (data ?? []).filter(isComment);
  const hasMore = rows.length > COMMENT_PAGE_SIZE;

  return privateJson({
    comments: rows.slice(0, COMMENT_PAGE_SIZE),
    hasMore,
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return apiError('POST /api/comments', 'UNSUPPORTED_MEDIA', 'Content-Type must be application/json', 415);
  }

  const rawBody = await request.text();
  if (rawBody.length > 8_000) {
    return apiError('POST /api/comments', 'PAYLOAD_TOO_LARGE', 'Request body is too large', 413);
  }

  const payload = (() => {
    try {
      return JSON.parse(rawBody) as unknown;
    } catch {
      return null;
    }
  })();
  const parsedBody = commentPostSchema.safeParse(payload);
  if (!parsedBody.success) {
    return apiError('POST /api/comments', 'VALIDATION', 'postId and a comment body are required', 400);
  }

  const postId = cleanText(parsedBody.data.postId, 80);
  const authorName = cleanText(parsedBody.data.authorName, 40) || '匿名訪客';
  const body = cleanText(parsedBody.data.body, 1000);

  if (!isUuid(postId) || body.length < 2) {
    return apiError('POST /api/comments', 'VALIDATION', 'postId and a comment body are required', 400);
  }

  const caller = clientAddress(request.headers);

  if (!await allowRateLimit({ bucket: 'comment', key: caller, limit: COMMENT_POST_LIMIT })) {
    return apiError('POST /api/comments', 'RATE_LIMITED', 'Too many comments', 429, {
      headers: { 'Retry-After': '60' },
    });
  }

  const supabase = createServerSupabaseClient();
  const { data: postData, error: postError } = await supabase
    .from('posts')
    .select(`
      id,
      category_id,
      title,
      summary,
      content,
      detail,
      type,
      created_at,
      source_url,
      categories (
        name,
        color_code
      )
    `)
    .eq('id', postId)
    .single();

  if (postError || !postData) {
    const missing = !postData && postError?.code === 'PGRST116';
    return apiError(
      'POST /api/comments',
      missing ? 'NOT_FOUND' : 'POST_LOOKUP_FAILED',
      missing ? 'Post not found' : 'Failed to load post',
      missing ? 404 : 500,
      { detail: postError },
    );
  }

  const post = formatPostRow(postData);
  if (!post) {
    return apiError('POST /api/comments', 'NOT_FOUND', 'Post not found', 404);
  }

  const aiReply = await generateReply(post, body);
  const { data: comment, error: insertError } = await supabase
    .from('comments')
    .insert({
      post_id: postId,
      author_name: authorName,
      body,
      ai_reply: aiReply,
    })
    .select('id,post_id,author_name,body,ai_reply,created_at')
    .single();

  if (insertError || !isComment(comment)) {
    return apiError('POST /api/comments', 'COMMENT_SAVE_FAILED', 'Failed to save comment', 500, {
      detail: insertError,
    });
  }

  return privateJson({ comment }, 201);
}
