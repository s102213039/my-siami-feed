import type { Metadata } from 'next';
import AuthorLeaderboard from '@/components/AuthorLeaderboard';

export const metadata: Metadata = {
  title: '作者排行 | Siami Feed',
};

export default function AuthorsPage() {
  return <AuthorLeaderboard />;
}
