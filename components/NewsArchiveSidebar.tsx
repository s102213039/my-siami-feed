"use client";

import { memo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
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
}

function NewsArchiveSidebar({
  groups,
  collapsedDates,
  selectedPostId,
  onToggleDate,
  onSelectPost,
}: NewsArchiveSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (groups.length === 0) {
    return null;
  }

  const totalPosts = groups.reduce((sum, group) => sum + group.posts.length, 0);

  return (
    <aside aria-labelledby="archive-sidebar-heading" className="site-nav mb-6 lg:mb-0">
      <div className="rounded-xl border border-line bg-surface p-4 shadow-lg lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="archive-sidebar-nav"
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
        >
          <span>
            <span className="block text-xs font-semibold uppercase tracking-[0.24em] text-accent">
              歷史新聞
            </span>
            <span className="mt-1 block text-sm font-semibold text-ink">
              依日期瀏覽（共 {totalPosts} 則）
            </span>
          </span>
          <span className="shrink-0 text-muted">
            {mobileOpen ? (
              <ChevronDown size={18} aria-hidden="true" />
            ) : (
              <ChevronRight size={18} aria-hidden="true" />
            )}
          </span>
        </button>

        <div className="hidden lg:block">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">
            歷史新聞
          </p>
          <h2 id="archive-sidebar-heading" className="mt-1 mb-4 text-sm font-semibold text-ink">
            依日期瀏覽
          </h2>
        </div>

        <nav id="archive-sidebar-nav" aria-label="歷史新聞日期清單" className={mobileOpen ? 'mt-4 space-y-3' : 'hidden space-y-3 lg:mt-0 lg:block'}>
          {groups.map((group) => {
            const isCollapsed = collapsedDates.has(group.dateKey);
            const listId = `archive-group-${group.dateKey}`;

            return (
              <section key={group.dateKey} className="rounded-xl border border-line bg-elevated">
                <button
                  type="button"
                  onClick={() => onToggleDate(group.dateKey)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink transition hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  aria-expanded={!isCollapsed}
                  aria-controls={!isCollapsed ? listId : undefined}
                >
                  <span>{group.label}</span>
                  <span className="flex items-center gap-1 text-xs font-normal text-muted">
                    {group.posts.length} 則
                    {isCollapsed ? (
                      <ChevronRight size={16} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={16} aria-hidden="true" />
                    )}
                  </span>
                </button>

                {!isCollapsed && (
                  <ul id={listId} className="space-y-0.5 border-t border-line px-2 py-2">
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
                            className={`flex min-h-[44px] w-full items-center rounded-lg px-2 py-2 text-left text-xs leading-5 break-words transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                              isSelected
                                ? 'bg-accent-fill text-on-accent'
                                : 'text-muted hover:bg-surface hover:text-ink'
                            }`}
                          >
                            {post.title}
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
      </div>
    </aside>
  );
}

export default memo(NewsArchiveSidebar);
