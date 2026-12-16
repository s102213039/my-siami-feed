'use client';

import React, { useId, useState } from 'react';
import dynamic from 'next/dynamic';
import { Clock, ExternalLink, MessageCircle } from 'lucide-react';
import ListenArticle from '@/components/audio/ListenArticle';
import { formatTaipeiDate } from '@/lib/dates/taipei';
import { categoryBorderClass } from '@/lib/posts/categoryColor';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

const MarkdownContent = dynamic(() => import('@/components/MarkdownContent'));

function HeartIcon({ filled }: { filled: boolean }) {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
    );
}

function BookmarkIcon({ filled }: { filled: boolean }) {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
    );
}

function MarkButton({
    idleLabel,
    activeLabel,
    icon,
}: {
    idleLabel: string;
    activeLabel: string;
    icon: 'heart' | 'bookmark';
}) {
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
            className={`inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-medium hover:text-accent ${
                pressed ? 'text-accent' : 'text-muted'
            }${popping ? ' is-pop' : ''}`}
        >
            {icon === 'heart' ? <HeartIcon filled={pressed} /> : <BookmarkIcon filled={pressed} />}
            {pressed ? activeLabel : idleLabel}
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
    onToggle,
    children,
}: PostCardProps) {
    const headingId = useId();
    const discussionId = useId();
    const typeLabel = type === 'news' ? '新聞' : '留言';
    const safeSourceUrl = safeHttpUrl(sourceUrl);
    const detailContent = detail?.trim();
    const insightContent = content?.trim();
    const showSummaryLine = Boolean(summary);
    const showInsight = Boolean(
      insightContent
      && (!detailContent || insightContent !== detailContent)
    );

    return (
        <article
            aria-labelledby={headingId}
            className="group relative mb-4 break-inside-avoid rounded-xl border border-line bg-surface p-4 shadow-md transition-all hover:border-accent hover:bg-elevated sm:p-6"
        >
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium text-ink ${categoryBorderClass(categoryColor)}`}
                >
                    {categoryName}
                </span>
                <span className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-medium text-accent">
                    {typeLabel}
                </span>
                <time dateTime={createdAt} className="flex items-center gap-1 text-xs text-muted">
                    <Clock size={12} aria-hidden="true" />
                    {formatTaipeiDate(createdAt)}
                </time>
            </div>

            <h3 id={headingId} className="mb-2 break-words text-xl font-semibold text-ink">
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

            {showSummaryLine && (
                <p
                    className={`reading-body break-words text-muted ${
                        showFullSummary ? 'mb-4' : 'mb-3 line-clamp-2'
                    }`}
                >
                    {summary}
                </p>
            )}

            {showArticleBody && renderMarkdown && insightContent && (
                <div className="mb-4 rounded-xl border border-[#2a201c] bg-[#120f0e] p-4">
                    <p className="mb-2 text-xs font-semibold text-[#ff7447]">文章內容</p>
                    <MarkdownContent source={insightContent} />
                </div>
            )}

            {showArticleBody && !renderMarkdown && detailContent && (
                <div className="mb-4 rounded-xl border border-line bg-elevated p-4">
                    <p className="mb-2 text-xs font-semibold text-accent">文章內容</p>
                    <p className="reading-body whitespace-pre-line break-words text-ink">
                        {detailContent}
                    </p>
                </div>
            )}

            {showArticleBody && !renderMarkdown && showInsight && (
                <div className="mb-4 rounded-xl border border-line bg-elevated p-4">
                    <p className="mb-2 text-xs font-semibold text-accent">AI 整理</p>
                    <p className="reading-body whitespace-pre-line break-words text-ink">
                        {insightContent}
                    </p>
                </div>
            )}

            {showArticleBody && belowBody}

            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={isExpanded}
                    aria-controls={isExpanded && children ? discussionId : undefined}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted transition hover:bg-elevated hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                    <MessageCircle size={14} aria-hidden="true" />
                    {isExpanded ? '收合討論' : `展開討論 (${commentCount})`}
                </button>

                <MarkButton idleLabel="讚" activeLabel="已讚" icon="heart" />
                <MarkButton idleLabel="收藏" activeLabel="已收藏" icon="bookmark" />

                {safeSourceUrl && (
                    <a
                        href={safeSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`閱讀來源：${title}（另開新視窗）`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-accent transition hover:bg-elevated hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                        閱讀來源
                        <ExternalLink size={12} aria-hidden="true" />
                    </a>
                )}
            </div>

            <div className="mt-3">
                <ListenArticle title={title} summary={summary} />
            </div>

            {isExpanded && children && (
                <div id={discussionId} className="mt-5 border-t border-line pt-5">
                    {children}
                </div>
            )}
        </article>
    );
}
