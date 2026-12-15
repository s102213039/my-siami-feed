import { memo } from 'react';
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
  if (groups.length === 0) {
    return null;
  }

  return (
    <aside className="site-nav mb-6 lg:mb-0">
      <div className="rounded-xl border border-line bg-surface p-4 shadow-lg lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">
          歷史新聞
        </p>
        <h2 className="mt-1 mb-4 text-sm font-semibold text-ink">
          依日期瀏覽
        </h2>

        <div className="space-y-3">
          {groups.map((group) => {
            const isCollapsed = collapsedDates.has(group.dateKey);

            return (
              <section key={group.dateKey} className="rounded-xl border border-line bg-elevated">
                <button
                  type="button"
                  onClick={() => onToggleDate(group.dateKey)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-semibold text-ink transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                  aria-expanded={!isCollapsed}
                >
                  <span>{group.label}</span>
                  <span className="flex items-center gap-1 text-xs font-normal text-muted">
                    {group.posts.length} 則
                    {isCollapsed ? (
                      <ChevronRight size={16} aria-hidden />
                    ) : (
                      <ChevronDown size={16} aria-hidden />
                    )}
                  </span>
                </button>

                {!isCollapsed && (
                  <ul className="space-y-0.5 border-t border-line px-2 py-2">
                    {group.posts.map((post) => {
                      const isSelected = selectedPostId === post.id;

                      return (
                        <li key={post.id}>
                          <button
                            type="button"
                            onClick={() => onSelectPost(post.id)}
                            aria-current={isSelected ? 'true' : undefined}
                            className={`w-full rounded-lg px-2 py-2 text-left text-xs leading-5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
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
        </div>
      </div>
    </aside>
  );
}

export default memo(NewsArchiveSidebar);
