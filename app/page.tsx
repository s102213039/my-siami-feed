import FeedClient from '@/components/FeedClient';
import { loadCachedInitialFeedData } from '@/lib/feed/initialData';

export const revalidate = 60;

export default async function Home() {
  const initialData = await loadCachedInitialFeedData();

  return (
    <FeedClient
      initialPosts={initialData.posts}
      initialCategories={initialData.categories}
      initialCommentCounts={initialData.commentCounts}
      initialPostsHasMore={initialData.postsHasMore}
      initialStockQuotes={initialData.stockQuotes}
      initialTodayDateKey={initialData.todayDateKey}
      initialDataLoaded={initialData.initialDataLoaded}
      initialCategoriesLoaded={initialData.initialCategoriesLoaded}
      initialQuotesLoaded={initialData.initialQuotesLoaded}
    />
  );
}
