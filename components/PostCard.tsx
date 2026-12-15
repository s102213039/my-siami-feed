"use client";

import React, { useId } from 'react';
import { Clock, ExternalLink, MessageCircle } from 'lucide-react';
import MarkdownContent from '@/components/MarkdownContent';
import { getContrastingTextColor } from '@/lib/a11y/contrast';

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
            className="group relative rounded-2xl border border-[#2a201c] bg-[#1b1715] p-6 shadow-[0_18px_60px_rgba(0,0,0,0.24)] transition-all hover:border-[#ff7447]/50 hover:bg-[#211b18] mb-4"
        >
            <div className="flex items-center gap-2 mb-3">
                <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                    style={{
                        backgroundColor: categoryColor,
                        color: getContrastingTextColor(categoryColor),
                    }}
                >
                    {categoryName}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#2b2420] text-[10px] font-medium text-[#ffb199]">
                    {typeLabel}
                </span>
                <time
                    dateTime={createdAt}
                    className="flex items-center gap-1 text-xs text-zinc-400"
                >
                    <Clock size={12} aria-hidden="true" />
                    {new Date(createdAt).toLocaleDateString()}
                </time>
            </div>

            <h3
                id={headingId}
                className="mb-2 text-xl font-semibold text-zinc-50 transition-colors group-hover:text-[#ff7447]"
            >
                {title}
            </h3>

            {showSummaryLine && (
                <p
                    className={`text-sm leading-relaxed text-zinc-400 ${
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
                <div className="mb-4 rounded-xl border border-[#2a201c] bg-[#120f0e] p-4">
                    <p className="mb-2 text-xs font-semibold text-[#ff7447]">文章內容</p>
                    <p className="whitespace-pre-line text-sm leading-7 text-zinc-300">
                        {detailContent}
                    </p>
                </div>
            )}

            {showArticleBody && !renderMarkdown && showInsight && (
                <div className="mb-4 rounded-xl border border-[#2a201c] bg-[#120f0e]/60 p-4">
                    <p className="mb-2 text-xs font-semibold text-[#ffb199]">AI 整理</p>
                    <p className="whitespace-pre-line text-sm leading-7 text-zinc-300">
                        {insightContent}
                    </p>
                </div>
            )}

            {showArticleBody && belowBody}

            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={isExpanded}
                    aria-controls={discussionId}
                    className="inline-flex items-center gap-1 rounded text-xs font-medium text-zinc-400 hover:text-[#ff7447] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7447]"
                >
                    <MessageCircle size={14} aria-hidden="true" />
                    {isExpanded ? '收合討論' : `展開討論 (${commentCount})`}
                </button>

                {sourceUrl && (
                    <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`閱讀來源：${title}（另開新視窗）`}
                        className="inline-flex items-center gap-1 rounded text-xs font-medium text-[#ff7447] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7447]"
                    >
                        閱讀來源
                        <ExternalLink size={12} aria-hidden="true" />
                    </a>
                )}
            </div>

            {isExpanded && children && (
                <div id={discussionId} className="mt-5 border-t border-[#2a201c] pt-5">
                    {children}
                </div>
            )}
        </article>
    );
}
