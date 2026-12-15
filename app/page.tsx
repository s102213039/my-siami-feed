import FeedClient from '@/components/FeedClient';
import { loadInitialFeedData } from '@/lib/feed/initialData';

export const revalidate = 60;

export default async function Home() {
  const initialData = await loadInitialFeedData();

  return (
    <FeedClient
      initialPosts={initialData.posts}
      initialCategories={initialData.categories}
      initialCommentCounts={initialData.commentCounts}
      initialStockQuotes={initialData.stockQuotes}
      initialTodayDateKey={initialData.todayDateKey}
      initialDataLoaded={initialData.initialDataLoaded}
      initialQuotesLoaded={initialData.initialQuotesLoaded}
    />
  );
}
