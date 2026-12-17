"use client";

import { memo, useState } from 'react';
import { Calendar, ChevronDown, ChevronRight } from 'lucide-react';
import type { Post } from '@/lib/types';

export interface ArchiveDateGroup {
  dateKey: string;
  label: string;
  posts: Post[];
}

interface NewsArchiveSidebarProps {
  groups: ArchiveDateGroup[];
  collapsedDates: ReadonlySet<string>;
  selectedPostId: string | null;
  onToggleDate: (dateKey: string) => void;
  onSelectPost: (postId: string) => void;
  embedded?: boolean;
}

function NewsArchiveSidebar({
  groups,
  collapsedDates,
  selectedPostId,
  onToggleDate,
  onSelectPost,
  embedded = false,
}: NewsArchiveSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (groups.length === 0) {
    return null;
  }

  const totalPosts = groups.reduce((sum, group) => sum + group.posts.length, 0);

  const renderDateGroups = () => (
    <nav id="archive-sidebar-nav" aria-label="歷史新聞日期清單" className="space-y-1">
      {groups.map((group) => {
        const isCollapsed = collapsedDates.has(group.dateKey);
        const listId = `archive-group-${group.dateKey}`;

        return (
          <section key={group.dateKey} className="rounded-lg border border-line/30 bg-elevated/45">
            <button
              type="button"
              onClick={() => onToggleDate(group.dateKey)}
              className="flex min-h-[36px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-ink transition hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              aria-expanded={!isCollapsed}
              aria-controls={!isCollapsed ? listId : undefined}
            >
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={12} className="text-muted" aria-hidden="true" />
                <span>{group.label}</span>
              </span>
              <span className="flex items-center gap-1 text-[11px] font-normal tabular-nums text-muted">
                {group.posts.length}
                {isCollapsed ? (
                  <ChevronRight size={13} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} aria-hidden="true" />
                )}
              </span>
            </button>

            {!isCollapsed && (
              <ul id={listId} className="space-y-0.5 border-t border-line/25 px-1.5 py-1.5">
                {group.posts.map((post) => {
                  const isSelected = selectedPostId === post.id;

                  return (
                    <li key={post.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPost(post.id);
                          setMobileOpen(false);
                        }}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`flex min-h-[34px] w-full items-center rounded-md px-2 py-1.5 text-left text-xs leading-snug break-words transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          isSelected
                            ? 'bg-accent-fill font-medium text-on-accent'
                            : 'text-muted hover:bg-surface hover:text-ink'
                        }`}
                      >
                        <span className="line-clamp-2">{post.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </nav>
  );

  if (embedded) {
    return (
      <section aria-labelledby="archive-sidebar-heading" className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2
            id="archive-sidebar-heading"
            className="text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            歷史新聞
          </h2>
          <span className="text-[11px] tabular-nums text-muted">{totalPosts} 則</span>
        </div>
        {renderDateGroups()}
      </section>
    );
  }

  return (
    <aside aria-labelledby="archive-sidebar-heading" className="site-nav mb-4 lg:mb-0">
      <div className="rounded-xl border border-line/35 bg-surface p-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="archive-sidebar-nav"
          className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
        >
          <span className="text-xs font-semibold text-ink">
            歷史新聞（共 {totalPosts} 則）
          </span>
          <span className="shrink-0 text-muted">
            {mobileOpen ? (
              <ChevronDown size={16} aria-hidden="true" />
            ) : (
              <ChevronRight size={16} aria-hidden="true" />
            )}
          </span>
        </button>

        <h2
          id="archive-sidebar-heading"
          className="mb-2.5 hidden text-xs font-semibold uppercase tracking-wider text-accent lg:block"
        >
          歷史新聞（{totalPosts}）
        </h2>

        <div className={mobileOpen ? 'mt-2.5' : 'hidden lg:block'}>
          {renderDateGroups()}
        </div>
      </div>
    </aside>
  );
}

export default memo(NewsArchiveSidebar);
