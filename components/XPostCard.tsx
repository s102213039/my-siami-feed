'use client';

import React, { useState } from 'react';
import { ExternalLink, Eye, Heart, MessageCircle, Quote, Repeat2 } from 'lucide-react';
import type { XPost } from '@/lib/types';
import { linkPreviews } from '@/lib/x/preview.mjs';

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

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-zinc-500" title={label}>
      {icon}
      <span className="sr-only">{label}</span>
      {formatCount(value)}
    </span>
  );
}

function hostLabel(value: string) {
  try {
    return new URL(value).host;
  } catch {
    return value;
  }
}

export default function XPostCard({
  post,
  replies,
  expanded,
  repliesLoading,
  active = false,
  followed = false,
  saved = false,
  onToggle,
  onFollow,
  onSave,
}: {
  post: XPost;
  replies?: XPost[];
  expanded: boolean;
  repliesLoading: boolean;
  active?: boolean;
  followed?: boolean;
  saved?: boolean;
  onToggle: () => void;
  onFollow?: (username: string) => void;
  onSave?: (id: string) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const originalUrl = safeHttpUrl(post.url);
  const name = displayName(post);
  const preview = linkPreviews(post);

  return (
    <article
      id={`x-post-${post.id}`}
      tabIndex={active ? 0 : -1}
      aria-current={active ? 'true' : undefined}
      aria-label={`貼文，${name}`}
      className={`rounded-2xl border bg-[#1b1715] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24)] outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447] ${
        active ? 'border-[#ff7447] ring-2 ring-[#ff7447]/40' : 'border-[#2a201c]'
      }`}
    >
      <div className="flex gap-3">
        <Avatar name={name} url={post.author_avatar_url} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-semibold text-zinc-50">{name}</p>
            {post.author_username && (
              <p className="text-xs text-zinc-500">@{post.author_username}</p>
            )}
            {post.author_username && onFollow && (
              <button
                type="button"
                aria-pressed={followed}
                aria-label={followed ? `取消追蹤 ${post.author_username}` : `追蹤 ${post.author_username}`}
                onClick={() => onFollow(post.author_username || '')}
                className="rounded text-xs font-medium text-[#ffb199] hover:text-[#ff7447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]"
              >
                {followed ? '已追蹤' : '追蹤'}
              </button>
            )}
            <span className="rounded-full bg-[#2b2420] px-2 py-0.5 text-[10px] font-medium text-[#ffb199]">
              {topicLabel(post.topic)}
            </span>
            <time className="text-xs text-zinc-500" dateTime={post.created_at ?? undefined}>
              {formatTaipeiTime(post.created_at)}
            </time>
          </div>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-200">{post.text}</p>
          {preview.image && !imageFailed && (
            <a href={preview.image} target="_blank" rel="noopener noreferrer" className="mt-3 block">
              {/* 網址來自貼文內文，不經過圖片代理。 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.image}
                alt=""
                className="max-h-64 w-full rounded-xl object-cover"
                onError={() => setImageFailed(true)}
              />
            </a>
          )}
          {preview.links.length > 0 && (
            <ul className="mt-3 space-y-2">
              {preview.links.map((link) => (
                <li key={link}>
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl bg-[#120f0e] px-3 py-2"
                  >
                    <span className="block text-xs text-zinc-500">{hostLabel(link)}</span>
                    <span className="block truncate text-sm text-[#ff7447]">{link}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Metric icon={<Heart size={13} />} label="喜歡" value={post.like_count} />
            <Metric icon={<Repeat2 size={13} />} label="轉貼" value={post.repost_count} />
            <Metric icon={<MessageCircle size={13} />} label="回覆" value={post.reply_count} />
            <Metric icon={<Quote size={13} />} label="引用" value={post.quote_count} />
            {post.view_count != null && (
              <Metric icon={<Eye size={13} />} label="瀏覽" value={post.view_count} />
            )}
            <a href={`/x/${encodeURIComponent(post.id)}`} className="rounded text-xs font-medium text-[#ff7447] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]">
              永久連結
            </a>
            {originalUrl && (
              <a href={originalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#ff7447] hover:underline">
                原文
                <ExternalLink size={12} />
              </a>
            )}
            {onSave && (
              <button
                type="button"
                aria-pressed={saved}
                aria-label={saved ? '取消收藏' : '收藏'}
                onClick={() => onSave(post.id)}
                className="rounded text-xs font-medium text-[#ffb199] hover:text-[#ff7447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]"
              >
                {saved ? '已收藏' : '收藏'}
              </button>
            )}
            <button type="button" aria-expanded={expanded} onClick={onToggle} className="rounded text-xs font-medium text-zinc-400 hover:text-[#ff7447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]">
              {expanded ? '收合留言' : '展開留言'}
            </button>
          </div>
        </div>
      </div>
      {expanded && (
        <div className="mt-4 space-y-3 border-t border-[#2a201c] pt-4">
          {repliesLoading && !replies ? (
            <p className="text-sm text-zinc-500">讀取留言中...</p>
          ) : replies && replies.length > 0 ? (
            replies.map((reply) => {
              const replyName = displayName(reply);
              const replyUrl = safeHttpUrl(reply.url);
              return (
                <div key={reply.id} className="rounded-xl border border-[#2a201c] bg-[#120f0e] p-4">
                  <div className="flex gap-3">
                    <Avatar name={replyName} url={reply.author_avatar_url} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-zinc-100">{replyName}</p>
                        {reply.author_username && <p className="text-xs text-zinc-500">@{reply.author_username}</p>}
                        <time className="text-xs text-zinc-600">{formatTaipeiTime(reply.created_at)}</time>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-300">{reply.text}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <Metric icon={<Heart size={12} />} label="喜歡" value={reply.like_count} />
                        <Metric icon={<Repeat2 size={12} />} label="轉貼" value={reply.repost_count} />
                        {replyUrl && (
                          <a href={replyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#ff7447] hover:underline">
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
}
