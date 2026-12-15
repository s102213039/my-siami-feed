import { NextResponse } from 'next/server';
import { commentListQuerySchema, commentPostSchema } from '@/lib/api/schemas';
import { fetchMarketQuote, generateCommentReply } from '@/lib/ai/commentReply';
import { COMMENT_PAGE_SIZE, readCommentOffset } from '@/lib/comments/paging';
import { allowCommentPost } from '@/lib/comments/rateLimit';
import { isComment, formatPostRow } from '@/lib/posts/rows';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { cleanText } from '@/lib/text/cleanText';
import { isUuid } from '@/lib/text/isUuid';
import type { Post } from '@/lib/types';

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
    return NextResponse.json({ error: 'postId is required' }, { status: 400 });
  }

  const postId = cleanText(parsedQuery.data.postId, 80);

  if (!isUuid(postId)) {
    return NextResponse.json({ error: 'postId is required' }, { status: 400 });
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
    console.error('Comment list failed:', error);
    return NextResponse.json({ error: 'Failed to load comments' }, { status: 500 });
  }

  const rows = (data ?? []).filter(isComment);
  const hasMore = rows.length > COMMENT_PAGE_SIZE;

  return NextResponse.json({
    comments: rows.slice(0, COMMENT_PAGE_SIZE),
    hasMore,
  });
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsedBody = commentPostSchema.safeParse(payload);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: 'postId and a comment body are required' },
      { status: 400 }
    );
  }

  const postId = cleanText(parsedBody.data.postId, 80);
  const authorName = cleanText(parsedBody.data.authorName, 40) || '匿名訪客';
  const body = cleanText(parsedBody.data.body, 1000);

  if (!isUuid(postId) || body.length < 2) {
    return NextResponse.json(
      { error: 'postId and a comment body are required' },
      { status: 400 }
    );
  }

  const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || 'unknown';

  if (!allowCommentPost(caller)) {
    return NextResponse.json({ error: 'Too many comments' }, { status: 429 });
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
    console.error('Comment post lookup failed:', postError);
    const missing = !postData && postError?.code === 'PGRST116';
    return NextResponse.json(
      { error: missing ? 'Post not found' : 'Failed to load post' },
      { status: missing ? 404 : 500 }
    );
  }

  const post = formatPostRow(postData);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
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
    console.error('Comment insert failed:', insertError);
    return NextResponse.json({ error: 'Failed to save comment' }, { status: 500 });
  }

  return NextResponse.json({ comment }, { status: 201 });
}
