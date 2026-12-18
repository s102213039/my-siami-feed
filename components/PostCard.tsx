'use client';

import React, { useId, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowBigUp, Bookmark, Clock, ExternalLink, MessageCircle } from 'lucide-react';
import ListenArticle from '@/components/audio/ListenArticle';
import { formatTaipeiDate } from '@/lib/dates/taipei';
import { categoryBorderClass } from '@/lib/posts/categoryColor';
import { extractSourceLabel, resolveCardBodies } from '@/lib/posts/dedupeText';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

const MarkdownContent = dynamic(() => import('@/components/MarkdownContent'));

function UpvoteColumn() {
  const [pressed, setPressed] = useState(false);
  const [popping, setPopping] = useState(false);

  return (
    <div className="flex w-10 shrink-0 flex-col items-center pt-0.5">
      <button
        type="button"
        aria-pressed={pressed}
        aria-label={pressed ? '已讚' : '讚'}
        onClick={() => {
          setPressed((current) => !current);
          setPopping(false);
          requestAnimationFrame(() => {
            setPopping(true);
          });
        }}
        onAnimationEnd={(event) => {
          if (event.animationName !== 'like-pop') return;
          setPopping(false);
        }}
        className={`flex min-h-[44px] w-10 flex-col items-center justify-center gap-0.5 rounded-lg border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          pressed
            ? 'border-accent bg-elevated text-accent'
            : 'border-line/40 bg-elevated/50 text-muted hover:border-accent/60 hover:text-accent'
        }${popping ? ' is-pop' : ''}`}
      >
        <ArrowBigUp
          size={16}
          fill={pressed ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
        <span className="text-[11px] font-semibold tabular-nums leading-none">
          {pressed ? 1 : 0}
        </span>
      </button>
    </div>
  );
}

function BookmarkButton() {
  const [pressed, setPressed] = useState(false);
  const [popping, setPopping] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => {
        setPressed((current) => !current);
        setPopping(false);
        requestAnimationFrame(() => {
          setPopping(true);
        });
      }}
      onAnimationEnd={(event) => {
        if (event.animationName !== 'like-pop') return;
        setPopping(false);
      }}
      className={`inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        pressed
          ? 'bg-elevated text-accent'
          : 'text-muted hover:bg-elevated hover:text-accent'
      }${popping ? ' is-pop' : ''}`}
    >
      <Bookmark size={13} fill={pressed ? 'currentColor' : 'none'} aria-hidden="true" />
      <span>{pressed ? '已收藏' : '收藏'}</span>
    </button>
  );
}

interface PostCardProps {
  title: string;
  summary: string;
  content?: string;
  detail?: string;
  type: 'news' | 'message';
  categoryName: string;
  categoryColor: string;
  createdAt: string;
  sourceUrl?: string;
  commentCount?: number;
  isExpanded: boolean;
  showFullSummary?: boolean;
  showArticleBody?: boolean;
  renderMarkdown?: boolean;
  belowBody?: React.ReactNode;
  className?: string;
  onToggle: () => void;
  children?: React.ReactNode;
}

export default function PostCard({
  title,
  summary,
  content,
  detail,
  type,
  categoryName,
  categoryColor,
  createdAt,
  sourceUrl,
  commentCount = 0,
  isExpanded,
  showFullSummary = false,
  showArticleBody = true,
  renderMarkdown = false,
  belowBody,
  className,
  onToggle,
  children,
}: PostCardProps) {
  const headingId = useId();
  const discussionId = useId();
  const safeSourceUrl = safeHttpUrl(sourceUrl);
  const sourceLabel = useMemo(() => extractSourceLabel(safeSourceUrl), [safeSourceUrl]);
  const bodies = useMemo(
    () => resolveCardBodies({ title, summary, detail, content, renderMarkdown }),
    [title, summary, detail, content, renderMarkdown],
  );
  const speechSummary = bodies.summary || bodies.detail || bodies.insight;

  return (
    <article
      aria-labelledby={headingId}
      className={`group relative break-inside-avoid rounded-xl border border-line/70 bg-surface px-4 py-3.5 transition-colors hover:border-accent/60 sm:px-5 sm:py-4${className ? ` ${className}` : ''}`}
    >
      <div className="flex items-start gap-3">
        <UpvoteColumn />

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium leading-none text-ink ${categoryBorderClass(categoryColor)}`}
            >
              {categoryName}
            </span>
            {type === 'message' && (
              <span className="rounded-md bg-elevated px-1.5 py-0.5 text-[10px] font-medium leading-none text-accent">
                留言
              </span>
            )}
            {sourceLabel && (
              <span className="font-medium text-ink/80">{sourceLabel}</span>
            )}
            <time dateTime={createdAt} className="inline-flex items-center gap-1 text-[11px] text-muted">
              <Clock size={11} aria-hidden="true" />
              {formatTaipeiDate(createdAt)}
            </time>
          </div>

          <h3 id={headingId} className="break-words text-[15px] font-semibold leading-snug text-ink sm:text-base">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={isExpanded}
              aria-controls={isExpanded && children ? discussionId : undefined}
              className="rounded text-left transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {title}
            </button>
          </h3>

          {bodies.summary && (
            <p
              className={`reading-body mt-1.5 break-words text-muted ${
                showFullSummary ? '' : 'line-clamp-2'
              }`}
            >
              {bodies.summary}
            </p>
          )}

          {showArticleBody && renderMarkdown && bodies.insight && (
            <div className="mt-3 border-l-2 border-accent/60 bg-elevated/45 py-2 pl-3.5 pr-3 rounded-r-lg">
              <p className="mb-1.5 text-[11px] font-semibold text-accent">文章整理</p>
              <MarkdownContent source={bodies.insight} />
            </div>
          )}

          {showArticleBody && !renderMarkdown && bodies.detail && (
            <div className="mt-3 border-l-2 border-line bg-elevated/40 py-2 pl-3.5 pr-3 rounded-r-lg">
              <p className="reading-body whitespace-pre-line break-words text-ink/90">
                {bodies.detail}
              </p>
            </div>
          )}

          {showArticleBody && !renderMarkdown && bodies.insight && (
            <div className="mt-2.5 border-l-2 border-accent/60 bg-elevated/50 py-2 pl-3.5 pr-3 rounded-r-lg">
              <p className="mb-1 text-[11px] font-semibold text-accent">AI 整理</p>
              <p className="reading-body whitespace-pre-line break-words text-ink/90">
                {bodies.insight}
              </p>
            </div>
          )}

          {showArticleBody && belowBody}

          <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-line/25 pt-2 sm:gap-1.5">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={isExpanded}
              aria-controls={isExpanded && children ? discussionId : undefined}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-elevated hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <MessageCircle size={13} aria-hidden="true" />
              <span>{isExpanded ? '收合討論' : `展開討論 (${commentCount})`}</span>
            </button>

            <BookmarkButton />

            <ListenArticle title={title} summary={speechSummary} />

            {safeSourceUrl && (
              <a
                href={safeSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`閱讀來源：${title}（另開新視窗）`}
                className="ml-auto inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-accent transition hover:bg-elevated hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>閱讀來源</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>

      {isExpanded && children && (
        <div id={discussionId} className="mt-3 border-t border-line/35 pt-3.5 sm:pl-13">
          {children}
        </div>
      )}
    </article>
  );
}
