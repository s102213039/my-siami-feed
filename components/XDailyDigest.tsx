'use client';

import { taipeiDateLabel } from '@/lib/x/digestDate.mjs';

type DigestPost = {
  id: string;
  author_name: string | null;
  author_username: string | null;
  text: string;
  url: string | null;
  hot_score: number | null;
  created_at: string | null;
};

function httpUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}

function authorLabel(post: DigestPost) {
  if (post.author_name) return post.author_name;
  if (post.author_username) return `@${post.author_username}`;
  return '未知作者';
}

export default function XDailyDigest({ posts }: { posts: DigestPost[] }) {
  const items = Array.isArray(posts) ? posts : [];
  const today = taipeiDateLabel();

  return (
    <section className="mb-6" aria-label="今日精選">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">今日精選</h2>
        {today && (
          <a href={`/x/digest/${today}`} className="text-xs font-medium text-accent hover:underline">
            當日摘要
          </a>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-line/70 bg-surface px-5 py-8 text-center text-sm text-muted">
          過去 24 小時還沒有精選貼文。
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((post) => {
            const href = httpUrl(post.url);
            const score = Number(post.hot_score);
            const hot = Number.isFinite(score) ? score : 0;
            return (
              <li key={post.id} className="rounded-2xl border border-line/70 bg-surface p-4 text-ink">
                <p className="text-sm font-semibold">
                  {authorLabel(post)}
                  {post.author_name && post.author_username ? (
                    <span className="ml-2 text-xs font-normal text-muted">@{post.author_username}</span>
                  ) : null}
                </p>
                <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-ink/90">{post.text}</p>
                <div className="mt-2 flex items-center gap-3">
                  <p className="text-xs font-medium text-accent">熱度 {hot}</p>
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      原文
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
