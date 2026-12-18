"use client";

import { memo, useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronRight, History } from 'lucide-react';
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
  variant?: 'dropdown' | 'embedded' | 'sidebar';
  active?: boolean;
}

function NewsArchiveSidebar({
  groups,
  collapsedDates,
  selectedPostId,
  onToggleDate,
  onSelectPost,
  variant = 'dropdown',
  active = false,
}: NewsArchiveSidebarProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || variant !== 'dropdown') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open, variant]);

  if (groups.length === 0) {
    return null;
  }

  const totalPosts = groups.reduce((sum, group) => sum + group.posts.length, 0);

  const renderDateGroups = () => (
    <nav id="archive-sidebar-nav" aria-label="歷史新聞日期清單" className="divide-y divide-line/45">
      {groups.map((group) => {
        const isCollapsed = collapsedDates.has(group.dateKey);
        const listId = `archive-group-${group.dateKey}`;

        return (
          <section key={group.dateKey} className="py-1 first:pt-0 last:pb-0">
            <button
              type="button"
              onClick={() => onToggleDate(group.dateKey)}
              className="flex min-h-[36px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-ink transition hover:bg-elevated hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
              <ul id={listId} className="mt-1 space-y-0.5 pl-2">
                {group.posts.map((post) => {
                  const isSelected = selectedPostId === post.id;

                  return (
                    <li key={post.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPost(post.id);
                          setOpen(false);
                        }}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`flex min-h-[34px] w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs leading-snug break-words transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          isSelected
                            ? 'bg-accent-fill font-medium text-on-accent'
                            : 'text-muted hover:bg-elevated hover:text-ink'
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

  if (variant === 'dropdown') {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-haspopup="true"
          aria-controls="archive-dropdown-panel"
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            active
              ? 'bg-accent-fill text-on-accent'
              : 'text-ink hover:bg-elevated hover:text-accent'
          }`}
        >
          <History size={14} aria-hidden="true" />
          <span>歷史新聞</span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
              active ? 'bg-black/20 text-on-accent' : 'bg-elevated text-muted'
            }`}
          >
            {totalPosts}
          </span>
          <ChevronDown
            size={13}
            aria-hidden="true"
            className={`transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>

        {open && (
          <div
            id="archive-dropdown-panel"
            className="absolute left-0 top-full z-40 mt-2 max-h-[70vh] w-[min(92vw,360px)] overflow-y-auto rounded-xl border border-line bg-surface p-3 shadow-lg sm:left-auto sm:right-0"
          >
            <div className="mb-2 flex items-center justify-between border-b border-line/50 pb-2">
              <span className="text-xs font-semibold text-ink">歷史新聞</span>
              <span className="text-[11px] tabular-nums text-muted">共 {totalPosts} 則</span>
            </div>
            {renderDateGroups()}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'embedded') {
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
      <div className="rounded-xl border border-line/70 bg-surface p-3">
        <h2
          id="archive-sidebar-heading"
          className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-accent"
        >
          歷史新聞（{totalPosts}）
        </h2>
        {renderDateGroups()}
      </div>
    </aside>
  );
}

export default memo(NewsArchiveSidebar);
