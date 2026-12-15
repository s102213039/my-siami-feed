import React from 'react';
import { Clock, ExternalLink, MessageCircle } from 'lucide-react';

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
    onToggle,
    children,
}: PostCardProps) {
    const typeLabel = type === 'news' ? '新聞' : '留言';
    const detailContent = detail?.trim();
    const insightContent = content?.trim();
    const showSummaryLine = Boolean(summary);
    const showInsight = Boolean(
      insightContent
      && (!detailContent || insightContent !== detailContent)
    );

    return (
        <div className="group relative mb-4 break-inside-avoid rounded-xl border border-line bg-surface p-4 shadow-md transition-all hover:border-accent hover:bg-elevated sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                    className="rounded-full border px-2 py-0.5 text-[10px] font-medium text-ink"
                    style={{
                        backgroundColor: `color-mix(in srgb, ${categoryColor} 18%, transparent)`,
                        borderColor: `color-mix(in srgb, ${categoryColor} 55%, transparent)`,
                    }}
                >
                    {categoryName}
                </span>
                <span className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-medium text-accent">
                    {typeLabel}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted">
                    <Clock size={12} />
                    {new Date(createdAt).toLocaleDateString()}
                </span>
            </div>

            <h3 className="mb-2 break-words text-xl font-semibold text-ink transition-colors group-hover:text-accent">
                {title}
            </h3>

            {showSummaryLine && (
                <p
                    className={`reading-body text-muted ${
                        showFullSummary ? 'mb-4' : 'mb-3 line-clamp-2'
                    }`}
                >
                    {summary}
                </p>
            )}

            {showArticleBody && detailContent && (
                <div className="mb-4 rounded-xl border border-line bg-elevated p-4">
                    <p className="mb-2 text-xs font-semibold text-accent">文章內容</p>
                    <p className="reading-body whitespace-pre-line text-ink">
                        {detailContent}
                    </p>
                </div>
            )}

            {showArticleBody && showInsight && (
                <div className="mb-4 rounded-xl border border-line bg-elevated p-4">
                    <p className="mb-2 text-xs font-semibold text-accent">AI 整理</p>
                    <p className="reading-body whitespace-pre-line text-ink">
                        {insightContent}
                    </p>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={onToggle}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-accent"
                >
                    <MessageCircle size={14} />
                    {isExpanded ? '收合討論' : `展開討論 (${commentCount})`}
                </button>

                {sourceUrl && (
                    <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                    >
                        閱讀來源
                        <ExternalLink size={12} />
                    </a>
                )}
            </div>

            {isExpanded && children && (
                <div className="mt-5 border-t border-line pt-5">
                    {children}
                </div>
            )}
        </div>
    );
}
