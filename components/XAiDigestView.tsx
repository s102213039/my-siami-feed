import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileJson,
  Flame,
  Heart,
  Inbox,
  MessageSquare,
  Quote,
  Repeat2,
} from 'lucide-react';
import type { DigestWindowMode, RankedXPost, XAiDigestResult } from '@/lib/x-ai-digest/types';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

interface XAiDigestViewProps {
  result: XAiDigestResult;
  activeTopic?: string | null;
  activeLimit?: string | null;
}

function buildQueryString(params: {
  window?: DigestWindowMode | null;
  date?: string | null;
  topic?: string | null;
  limit?: string | null;
}) {
  const query = new URLSearchParams();
  if (params.window) query.set('window', params.window);
  if (params.window !== '24h' && params.date) query.set('date', params.date);
  if (params.topic) query.set('topic', params.topic);
  if (params.limit) query.set('limit', params.limit);
  return query.toString();
}

function buildDigestHref(params: {
  window?: DigestWindowMode | null;
  date?: string | null;
  topic?: string | null;
  limit?: string | null;
}) {
  const qs = buildQueryString(params);
  return qs ? `/x/ai-digest?${qs}` : '/x/ai-digest';
}

function buildApiHref(params: {
  window?: DigestWindowMode | null;
  date?: string | null;
  topic?: string | null;
  limit?: string | null;
}) {
  const qs = buildQueryString(params);
  return qs ? `/api/x/ai-digest?${qs}` : '/api/x/ai-digest';
}

function formatInteger(value: number) {
  return new Intl.NumberFormat('zh-TW').format(value);
}

function formatHeat(value: number) {
  return Number.isInteger(value)
    ? new Intl.NumberFormat('zh-TW').format(value)
    : new Intl.NumberFormat('zh-TW', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(value);
}

function renderAuthorLabel(post: RankedXPost) {
  if (post.author_name && post.author_username) {
    return {
      primary: post.author_name,
      secondary: `@${post.author_username}`,
    };
  }
  if (post.author_username) {
    return {
      primary: `@${post.author_username}`,
      secondary: null,
    };
  }
  if (post.author_name) {
    return {
      primary: post.author_name,
      secondary: null,
    };
  }
  return {
    primary: '未知作者',
    secondary: null,
  };
}

export default function XAiDigestView({
  result,
  activeTopic = null,
  activeLimit = null,
}: XAiDigestViewProps) {
  const currentMode: DigestWindowMode = result.window?.mode ?? 'today';
  const currentDate = result.window?.dateKey ?? null;
  const activeDateParam =
    currentMode === 'today' && result.window && !result.window.isToday
      ? result.window.dateKey
      : null;

  const apiHref = buildApiHref({
    window: currentMode,
    date: activeDateParam,
    topic: activeTopic,
    limit: activeLimit,
  });

  const todayModeHref = buildDigestHref({
    window: 'today',
    topic: activeTopic,
    limit: activeLimit,
  });

  const rolling24hHref = buildDigestHref({
    window: '24h',
    topic: activeTopic,
    limit: activeLimit,
  });

  const hasPosts = result.status === 'ok';
  const hasVisibleTopics = result.topics.length > 0;

  return (
    <main className="min-h-screen bg-[#080604] px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#ff7447] transition hover:text-[#ff8b63]"
          >
            <ArrowLeft size={16} />
            返回 Siami Feed
          </Link>

          <Link
            href={apiHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2a201c] bg-[#14100f] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#ff7447]/60 hover:text-zinc-50"
          >
            <FileJson size={14} />
            檢視唯讀 JSON API
          </Link>
        </div>

        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#ff7447]">
            X AI Discussion Digest
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
            每日 X 上 AI 討論重點
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            唯讀彙整 Supabase <code className="rounded bg-[#14100f] px-1.5 py-0.5 text-xs text-zinc-300">public.x_posts</code> 的貼文，依 AI 主題關鍵字分群並在各主題內按互動熱度排序。
          </p>
          {result.window && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Clock size={13} className="text-[#ff7447]" />
              目前時間窗：{result.window.label}
            </p>
          )}
        </header>

        <nav
          aria-label="時間範圍與日期切換"
          className="mb-6 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={todayModeHref}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                currentMode === 'today' && (result.window?.isToday ?? true)
                  ? 'border-[#ff7447] bg-[#ff7447]/15 text-[#ffb199]'
                  : 'border-[#2a201c] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
              }`}
            >
              當日（台北時間）
            </Link>
            <Link
              href={rolling24hHref}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                currentMode === '24h'
                  ? 'border-[#ff7447] bg-[#ff7447]/15 text-[#ffb199]'
                  : 'border-[#2a201c] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
              }`}
            >
              最近 24 小時
            </Link>
          </div>

          {result.window && (
            <div className="flex flex-wrap items-center gap-2">
              {result.window.prevDateKey && (
                <Link
                  href={buildDigestHref({
                    window: 'today',
                    date: result.window.prevDateKey,
                    topic: activeTopic,
                    limit: activeLimit,
                  })}
                  className="inline-flex items-center gap-1 rounded-full border border-[#2a201c] bg-[#14100f] px-3 py-1.5 text-xs text-zinc-300 transition hover:border-[#ff7447]/50 hover:text-zinc-50"
                >
                  <ChevronLeft size={14} />
                  前一天（{result.window.prevDateKey}）
                </Link>
              )}

              {currentDate && (
                <span className="px-2 font-mono text-xs text-zinc-400">
                  {currentDate}
                </span>
              )}

              {result.window.nextDateKey && (
                <Link
                  href={buildDigestHref({
                    window: 'today',
                    date: result.window.nextDateKey,
                    topic: activeTopic,
                    limit: activeLimit,
                  })}
                  className="inline-flex items-center gap-1 rounded-full border border-[#2a201c] bg-[#14100f] px-3 py-1.5 text-xs text-zinc-300 transition hover:border-[#ff7447]/50 hover:text-zinc-50"
                >
                  後一天（{result.window.nextDateKey}）
                  <ChevronRight size={14} />
                </Link>
              )}

              {currentMode === 'today' && !result.window.isToday && (
                <Link
                  href={buildDigestHref({
                    window: 'today',
                    topic: activeTopic,
                    limit: activeLimit,
                  })}
                  className="rounded-full border border-[#ff7447]/40 bg-[#14100f] px-3 py-1.5 text-xs font-medium text-[#ff7447] transition hover:border-[#ff7447]"
                >
                  回到今日
                </Link>
              )}
            </div>
          )}
        </nav>

        {(result.status === 'error' || result.status === 'invalid_params') && (
          <section
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-[#14100f] p-6"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-400" />
              <div className="space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-zinc-50">
                    {result.status === 'invalid_params'
                      ? '查詢參數格式無效'
                      : '暫時無法讀取 X 上 AI 討論資料'}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-zinc-300">
                    {result.error?.message || '請稍後再試，或切換其他時間範圍。'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/x/ai-digest"
                    className="rounded-full border border-[#ff7447]/60 bg-[#ff7447]/15 px-3.5 py-1.5 text-xs font-medium text-[#ffb199] transition hover:bg-[#ff7447]/25"
                  >
                    回到今日摘要
                  </Link>
                  <Link
                    href="/x/ai-digest?window=24h"
                    className="rounded-full border border-[#2a201c] bg-[#0d0a09] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#ff7447]/50"
                  >
                    改看最近 24 小時
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {result.status === 'empty' && (
          <section className="rounded-2xl border border-[#2a201c] bg-[#14100f] p-8 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center">
              <Inbox size={28} className="text-[#ff7447]" />
              <h2 className="mt-3 text-lg font-semibold text-zinc-50">
                這個時段目前沒有 X 上 AI 貼文
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {result.window?.label || '所選時間窗'}內尚未查到符合條件的貼文。你可以改看最近 24 小時或往前一天瀏覽。
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {currentMode !== '24h' && (
                  <Link
                    href={buildDigestHref({ window: '24h', limit: activeLimit })}
                    className="rounded-full border border-[#ff7447]/60 bg-[#ff7447]/15 px-4 py-2 text-xs font-medium text-[#ffb199] transition hover:bg-[#ff7447]/25"
                  >
                    切換最近 24 小時
                  </Link>
                )}
                {result.window?.prevDateKey && (
                  <Link
                    href={buildDigestHref({
                      window: 'today',
                      date: result.window.prevDateKey,
                      limit: activeLimit,
                    })}
                    className="rounded-full border border-[#2a201c] bg-[#0d0a09] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-[#ff7447]/50"
                  >
                    查看前一天（{result.window.prevDateKey}）
                  </Link>
                )}
                {result.window && !result.window.isToday && (
                  <Link
                    href="/x/ai-digest"
                    className="rounded-full border border-[#2a201c] bg-[#0d0a09] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-[#ff7447]/50"
                  >
                    回到今日
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}

        {hasPosts && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#2a201c] bg-[#14100f] p-4">
                <p className="text-xs text-zinc-500">納入分析貼文</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-50">
                  {formatInteger(result.summary.totalPosts)}
                </p>
              </div>
              <div className="rounded-xl border border-[#2a201c] bg-[#14100f] p-4">
                <p className="text-xs text-zinc-500">活躍 AI 主題數</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-50">
                  {formatInteger(result.summary.topicCount)}
                </p>
              </div>
              <div className="rounded-xl border border-[#2a201c] bg-[#14100f] p-4">
                <p className="text-xs text-zinc-500">最熱討論主題</p>
                <p className="mt-1.5 truncate text-base font-semibold text-[#ffb199]">
                  {result.summary.topTopic?.label || '--'}
                </p>
              </div>
              <div className="rounded-xl border border-[#2a201c] bg-[#14100f] p-4">
                <p className="text-xs text-zinc-500">總互動（讚 / 轉發）</p>
                <p className="mt-1.5 font-mono text-base font-semibold text-zinc-100">
                  {formatInteger(result.summary.totalLikes)} / {formatInteger(result.summary.totalReposts)}
                </p>
              </div>
            </div>

            {result.availableTopics.length > 0 && (
              <nav aria-label="主題篩選" className="flex flex-wrap items-center gap-2">
                <Link
                  href={buildDigestHref({
                    window: currentMode,
                    date: activeDateParam,
                    limit: activeLimit,
                  })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    !activeTopic
                      ? 'border-[#ff7447] bg-[#ff7447]/15 text-[#ffb199]'
                      : 'border-[#2a201c] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
                  }`}
                >
                  全部主題（{formatInteger(result.summary.totalPosts)}）
                </Link>

                {result.availableTopics.map((topic) => {
                  const isActive = activeTopic === topic.id;
                  return (
                    <Link
                      key={topic.id}
                      href={buildDigestHref({
                        window: currentMode,
                        date: activeDateParam,
                        topic: topic.id,
                        limit: activeLimit,
                      })}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        isActive
                          ? 'border-[#ff7447] bg-[#ff7447]/15 text-[#ffb199]'
                          : 'border-[#2a201c] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
                      }`}
                    >
                      {topic.label}（{topic.postCount}）
                    </Link>
                  );
                })}
              </nav>
            )}

            {!hasVisibleTopics ? (
              <section className="rounded-2xl border border-[#2a201c] bg-[#14100f] p-8 text-center">
                <div className="mx-auto flex max-w-md flex-col items-center">
                  <Inbox size={26} className="text-[#ff7447]" />
                  <h2 className="mt-3 text-base font-semibold text-zinc-50">
                    此主題在目前時段沒有討論貼文
                  </h2>
                  <p className="mt-1.5 text-sm text-zinc-400">
                    這個時間窗共有 {formatInteger(result.summary.totalPosts)} 則其他主題貼文，可切換上方分類或查看全部主題。
                  </p>
                  <Link
                    href={buildDigestHref({
                      window: currentMode,
                      date: activeDateParam,
                      limit: activeLimit,
                    })}
                    className="mt-4 rounded-full border border-[#ff7447]/60 bg-[#ff7447]/15 px-4 py-2 text-xs font-medium text-[#ffb199] transition hover:bg-[#ff7447]/25"
                  >
                    查看全部主題
                  </Link>
                </div>
              </section>
            ) : (
              <div className="space-y-8">
                {result.topics.map((group) => (
                  <section key={group.id} className="space-y-3">
                    <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#2a201c] pb-2.5">
                      <div>
                        <h2 className="text-xl font-semibold text-zinc-50">
                          {group.label}
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {group.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                        <span>{group.postCount} 則貼文</span>
                        <span className="inline-flex items-center gap-1 text-[#ffb199]">
                          <Flame size={13} />
                          主題總熱度 {formatHeat(group.totalHeat)}
                        </span>
                      </div>
                    </div>

                    {group.topKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-zinc-500">熱門關鍵詞：</span>
                        {group.topKeywords.map((keyword) => (
                          <span
                            key={keyword}
                            className="rounded-md bg-[#14100f] px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3">
                      {group.posts.map((post, index) => {
                        const author = renderAuthorLabel(post);
                        const rankLabel = String(index + 1).padStart(2, '0');
                        const originalUrl = safeHttpUrl(post.url);

                        return (
                          <article
                            key={post.id}
                            className="rounded-2xl border border-[#2a201c] bg-[#1b1715] p-5 transition hover:border-[#ff7447]/50"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded-md bg-[#2b2420] px-2 py-0.5 font-mono font-semibold text-[#ffb199]">
                                  {rankLabel}
                                </span>
                                <span className="font-semibold text-zinc-100">
                                  {author.primary}
                                </span>
                                {author.secondary && (
                                  <span className="text-zinc-500">{author.secondary}</span>
                                )}
                                {post.createdAtTaipei && (
                                  <span className="text-zinc-500">
                                    {post.createdAtTaipei} 台北時間
                                  </span>
                                )}
                              </div>

                              <span
                                title={
                                  post.scoreSource === 'hot_score'
                                    ? '採用資料表 hot_score 排序'
                                    : '採用互動加權熱度排序'
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-[#2b2420] px-2.5 py-0.5 font-mono text-xs font-medium text-[#ffb199]"
                              >
                                <Flame size={12} />
                                {formatHeat(post.heatScore)}
                              </span>
                            </div>

                            <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-zinc-200">
                              {post.text}
                            </p>

                            {post.matchedKeywords.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {post.matchedKeywords.slice(0, 4).map((kw) => (
                                  <span
                                    key={kw}
                                    className="rounded-md bg-[#120f0e] px-2 py-0.5 text-[11px] text-zinc-400"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#2a201c]/80 pt-3 text-xs text-zinc-400">
                              <div className="flex flex-wrap items-center gap-4">
                                <span className="inline-flex items-center gap-1">
                                  <Heart size={13} />
                                  {formatInteger(post.like_count)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Repeat2 size={13} />
                                  {formatInteger(post.repost_count)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare size={13} />
                                  {formatInteger(post.reply_count)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Quote size={13} />
                                  {formatInteger(post.quote_count)}
                                </span>
                                {post.view_count !== null && (
                                  <span className="inline-flex items-center gap-1">
                                    <Eye size={13} />
                                    {formatInteger(post.view_count)}
                                  </span>
                                )}
                              </div>

                              {originalUrl && (
                                <a
                                  href={originalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-[#ff7447] hover:underline"
                                >
                                  查看原文
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
