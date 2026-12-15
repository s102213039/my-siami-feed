import React from 'react';
import { Clock, ExternalLink, MessageCircle } from 'lucide-react';
import { formatTaipeiDate } from '@/lib/dates/taipei';
import { categoryBorderClass } from '@/lib/posts/categoryColor';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';
import MarkdownContent from '@/components/MarkdownContent';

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
        <div className="relative rounded-2xl border border-[#2a201c] bg-[#1b1715] p-6 shadow-[0_18px_60px_rgba(0,0,0,0.24)] transition-all hover:border-[#ff7447]/50 hover:bg-[#211b18] mb-4">
            <div className="flex items-center gap-2 mb-3">
                <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium text-zinc-100 ${categoryBorderClass(categoryColor)}`}
                >
                    {categoryName}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#2b2420] text-[10px] font-medium text-[#ffb199]">
                    {typeLabel}
                </span>
                <time dateTime={createdAt} className="flex items-center gap-1 text-xs text-zinc-400">
                    <Clock size={12} aria-hidden="true" />
                    {formatTaipeiDate(createdAt)}
                </time>
            </div>

            <h3 className="mb-2 text-xl font-semibold text-zinc-50">
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={isExpanded}
                    className="text-left transition-colors hover:text-[#ff7447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40"
                >
                    {title}
                </button>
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
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-[#ff7447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40"
                >
                    <MessageCircle size={14} aria-hidden="true" />
                    {isExpanded ? '收合討論' : `展開討論 (${commentCount})`}
                </button>

                {safeSourceUrl && (
                    <a
                        href={safeSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#ff7447] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40"
                    >
                        閱讀來源
                        <span className="sr-only">（另開視窗）</span>
                        <ExternalLink size={12} aria-hidden="true" />
                    </a>
                )}
            </div>

            {isExpanded && children && (
                <div className="mt-5 border-t border-[#2a201c] pt-5">
                    {children}
                </div>
            )}
        </div>
    );
}
