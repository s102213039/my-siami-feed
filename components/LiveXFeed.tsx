'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Eye, Heart, MessageCircle, Quote, Repeat2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { XPost } from '@/lib/types';

type XSort = 'latest' | 'hot';

const POST_COLUMNS = `
  id,
  kind,
  parent_id,
  author_username,
  author_name,
  author_avatar_url,
  text,
  url,
  created_at,
  like_count,
  repost_count,
  reply_count,
  quote_count,
  view_count,
  topic,
  hot_score,
  fetched_at
`;

function asCount(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function asOptionalNumber(value: unknown) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function mapRow(row: Record<string, unknown>): XPost {
  const kind = row.kind === 'reply' ? 'reply' : 'post';

  return {
    id: String(row.id ?? ''),
    kind,
    parent_id: row.parent_id ? String(row.parent_id) : null,
    author_username: row.author_username ? String(row.author_username) : null,
    author_name: row.author_name ? String(row.author_name) : null,
    author_avatar_url: row.author_avatar_url ? String(row.author_avatar_url) : null,
    text: String(row.text ?? ''),
    url: row.url ? String(row.url) : null,
    created_at: row.created_at ? String(row.created_at) : null,
    like_count: asCount(row.like_count),
    repost_count: asCount(row.repost_count),
    reply_count: asCount(row.reply_count),
    quote_count: asCount(row.quote_count),
    view_count: asOptionalNumber(row.view_count),
    topic: row.topic ? String(row.topic) : null,
    hot_score: asOptionalNumber(row.hot_score),
    fetched_at: row.fetched_at ? String(row.fetched_at) : null,
  };
}

function engagement(post: XPost) {
  return post.like_count + post.repost_count + post.reply_count + post.quote_count;
}

function hotRank(post: XPost) {
  return post.hot_score ?? engagement(post);
}

function formatTaipeiTime(value: string | null) {
  if (!value) return '時間未知';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '時間未知';
  return date.toLocaleString('zh-Hant-TW', {
    timeZone: 'Asia/Taipei',
    hour12: false,
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCount(value: number) {
  return value.toLocaleString('zh-Hant-TW');
}

function topicLabel(topic: string | null) {
  if (topic === 'ai-latest') return 'AI 最新';
  if (topic === 'ai-trending') return 'AI 熱門';
  return topic || '未標主題';
}

function safeHttpUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function displayName(post: XPost) {
  return post.author_name || (post.author_username ? `@${post.author_username}` : '未知作者');
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().slice(0, 1) || '?';

  if (!url || failed) {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2b2420] text-sm font-semibold text-[#ffb199]">
        {initial}
      </span>
    );
  }

  return (
    // 頭像網址來自外部貼文，網域不固定，不走 Next 圖片最佳化。
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className="h-10 w-10 shrink-0 rounded-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-zinc-500" title={label}>
      {icon}
      <span className="sr-only">{label}</span>
      {formatCount(value)}
    </span>
  );
}

export default function LiveXFeed() {
  const [sort, setSort] = useState<XSort>('latest');
  const [posts, setPosts] = useState<XPost[]>([]);
  const [repliesByParent, setRepliesByParent] = useState<Record<string, XPost[]>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyLoadingId, setReplyLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from('x_posts')
      .select(POST_COLUMNS)
      .eq('kind', 'post')
      .order(sort === 'latest' ? 'created_at' : 'hot_score', {
        ascending: false,
        nullsFirst: false,
      })
      .limit(40);

    if (queryError) throw queryError;

    const mapped = ((data ?? []) as Record<string, unknown>[]).map(mapRow);
    if (sort === 'hot') {
      mapped.sort((left, right) => {
        const score = hotRank(right) - hotRank(left);
        if (score !== 0) return score;
        return new Date(right.created_at ?? 0).getTime() - new Date(left.created_at ?? 0).getTime();
      });
    }
    setPosts(mapped);
  }, [sort]);

  const loadLastFetchedAt = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from('x_posts')
      .select('fetched_at')
      .order('fetched_at', { ascending: false })
      .limit(1);

    if (queryError) throw queryError;
    const row = (data ?? [])[0] as { fetched_at?: string | null } | undefined;
    setLastFetchedAt(row?.fetched_at ?? null);
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await Promise.all([loadPosts(), loadLastFetchedAt()]);
    } catch (caught) {
      console.error('Error fetching x_posts:', caught);
      setPosts([]);
      setLastFetchedAt(null);
      setError('暫時讀不到即時 X。資料表套用後，外部排程寫入的貼文會出現在這裡。');
    } finally {
      setLoading(false);
    }
  }, [loadLastFetchedAt, loadPosts]);

  const loadReplies = useCallback(async (postId: string) => {
    setReplyLoadingId(postId);
    try {
      const { data, error: queryError } = await supabase
        .from('x_posts')
        .select(POST_COLUMNS)
        .eq('kind', 'reply')
        .eq('parent_id', postId)
        .order('created_at', { ascending: true })
        .limit(50);

      if (queryError) throw queryError;

      setRepliesByParent((current) => ({
        ...current,
        [postId]: ((data ?? []) as Record<string, unknown>[]).map(mapRow),
      }));
    } catch (caught) {
      console.error('Error fetching x post replies:', caught);
      setRepliesByParent((current) => ({ ...current, [postId]: [] }));
    } finally {
      setReplyLoadingId(null);
    }
  }, []);

  useEffect(() => {
    const initialFetch = window.setTimeout(() => {
      void refresh();
    }, 0);

    const channel = supabase
      .channel('x-posts-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'x_posts' },
        () => {
          void refresh();
        }
      )
      .subscribe();

    return () => {
      window.clearTimeout(initialFetch);
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  const updatedLabel = useMemo(
    () => (lastFetchedAt ? formatTaipeiTime(lastFetchedAt) : null),
    [lastFetchedAt]
  );

  const togglePost = (postId: string) => {
    const nextId = expandedId === postId ? null : postId;
    setExpandedId(nextId);
    if (nextId && !repliesByParent[nextId]) {
      void loadReplies(nextId);
    }
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">即時 X</h2>
          <p className="mt-1 text-xs text-zinc-500">
            {updatedLabel
              ? `最後更新時間 ${updatedLabel}（台北時間）`
              : '尚無更新時間。外部排程約每 30 分鐘寫入一次。'}
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="排序">
          {([
            ['latest', 'AI 最新'],
            ['hot', 'AI 熱門'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={sort === value}
              onClick={() => {
                setSort(value);
                setLoading(true);
              }}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                sort === value
                  ? 'bg-[#ff7447] text-white'
                  : 'border border-[#332721] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#ff7447]" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#2a201c] bg-[#1b1715] px-6 py-16 text-center text-sm text-zinc-400">
          {error}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-[#2a201c] bg-[#1b1715] px-6 py-16 text-center">
          <p className="text-sm text-zinc-300">目前還沒有即時 X 貼文。</p>
          <p className="mt-2 text-xs text-zinc-500">
            外部排程寫入後，這裡會列出 AI 相關貼文。你可以改看「AI 最新」或「AI 熱門」。
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const replies = repliesByParent[post.id];
            const expanded = expandedId === post.id;
            const originalUrl = safeHttpUrl(post.url);
            const name = displayName(post);

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-[#2a201c] bg-[#1b1715] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24)]"
              >
                <div className="flex gap-3">
                  <Avatar name={name} url={post.author_avatar_url} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold text-zinc-50">{name}</p>
                      {post.author_username && (
                        <p className="text-xs text-zinc-500">@{post.author_username}</p>
                      )}
                      <span className="rounded-full bg-[#2b2420] px-2 py-0.5 text-[10px] font-medium text-[#ffb199]">
                        {topicLabel(post.topic)}
                      </span>
                      <time className="text-xs text-zinc-500" dateTime={post.created_at ?? undefined}>
                        {formatTaipeiTime(post.created_at)}
                      </time>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-200">
                      {post.text}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <Metric icon={<Heart size={13} />} label="喜歡" value={post.like_count} />
                      <Metric icon={<Repeat2 size={13} />} label="轉貼" value={post.repost_count} />
                      <Metric icon={<MessageCircle size={13} />} label="回覆" value={post.reply_count} />
                      <Metric icon={<Quote size={13} />} label="引用" value={post.quote_count} />
                      {post.view_count != null && (
                        <Metric icon={<Eye size={13} />} label="瀏覽" value={post.view_count} />
                      )}
                      {originalUrl && (
                        <a
                          href={originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#ff7447] hover:underline"
                        >
                          原文
                          <ExternalLink size={12} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => togglePost(post.id)}
                        className="text-xs font-medium text-zinc-400 hover:text-[#ff7447]"
                      >
                        {expanded ? '收合留言' : '展開留言'}
                      </button>
                    </div>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-4 space-y-3 border-t border-[#2a201c] pt-4">
                    {replyLoadingId === post.id && !replies ? (
                      <p className="text-sm text-zinc-500">讀取留言中...</p>
                    ) : replies && replies.length > 0 ? (
                      replies.map((reply) => {
                        const replyName = displayName(reply);
                        const replyUrl = safeHttpUrl(reply.url);
                        return (
                          <div
                            key={reply.id}
                            className="rounded-xl border border-[#2a201c] bg-[#120f0e] p-4"
                          >
                            <div className="flex gap-3">
                              <Avatar name={replyName} url={reply.author_avatar_url} />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold text-zinc-100">{replyName}</p>
                                  {reply.author_username && (
                                    <p className="text-xs text-zinc-500">@{reply.author_username}</p>
                                  )}
                                  <time className="text-xs text-zinc-600">
                                    {formatTaipeiTime(reply.created_at)}
                                  </time>
                                </div>
                                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-300">
                                  {reply.text}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                  <Metric icon={<Heart size={12} />} label="喜歡" value={reply.like_count} />
                                  <Metric icon={<Repeat2 size={12} />} label="轉貼" value={reply.repost_count} />
                                  {replyUrl && (
                                    <a
                                      href={replyUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-medium text-[#ff7447] hover:underline"
                                    >
                                      原文
                                      <ExternalLink size={12} />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="rounded-xl border border-[#2a201c] bg-[#120f0e] p-4 text-sm text-zinc-500">
                        這則貼文目前沒有留言。
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
