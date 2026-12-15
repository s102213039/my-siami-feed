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
        <h2 className="text-base font-semibold text-[#f8f4ef]">今日精選</h2>
        {today && (
          <a href={`/x/digest/${today}`} className="text-xs font-medium text-[#ff7447]">
            當日摘要
          </a>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-[#2a201c] bg-[#1b1715] px-5 py-8 text-center text-sm text-[#f8f4ef]">
          過去 24 小時還沒有精選貼文。
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((post) => {
            const href = httpUrl(post.url);
            const score = Number(post.hot_score);
            const hot = Number.isFinite(score) ? score : 0;
            return (
              <li key={post.id} className="rounded-2xl border border-[#2a201c] bg-[#1b1715] p-4 text-[#f8f4ef]">
                <p className="text-sm font-semibold">
                  {authorLabel(post)}
                  {post.author_name && post.author_username ? (
                    <span className="ml-2 text-xs font-normal">@{post.author_username}</span>
                  ) : null}
                </p>
                <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6">{post.text}</p>
                <p className="mt-2 text-xs text-[#ff7447]">熱度 {hot}</p>
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-xs font-medium text-[#ff7447] hover:underline"
                  >
                    原文
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
