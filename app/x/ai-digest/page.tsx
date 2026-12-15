import type { Metadata } from 'next';
import XAiDigestView from '@/components/XAiDigestView';
import { loadXAiDigest } from '@/lib/x-ai-digest/loadDigest';
import { getTopicMetadata } from '@/lib/x-ai-digest/topics.mjs';

export const dynamic = 'force-dynamic';

type SearchParamsRecord = Record<string, string | string[] | undefined>;

type PageProps = {
  searchParams: Promise<SearchParamsRecord>;
};

function firstParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' && value[0].trim() !== '' ? value[0].trim() : null;
  }
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const windowParam = firstParam(params.window);
  const dateParam = firstParam(params.date);
  const topicParam = firstParam(params.topic);
  const topicMeta = topicParam ? getTopicMetadata(topicParam) : null;

  const scopeLabel = windowParam === '24h'
    ? '最近 24 小時'
    : dateParam
      ? `台北時間 ${dateParam}`
      : '今日';

  const titlePrefix = topicMeta
    ? `${scopeLabel} ${topicMeta.label} | X 上 AI 討論重點`
    : `${scopeLabel} X 上 AI 討論重點`;

  return {
    title: `${titlePrefix} | Siami Feed`,
    description: '唯讀彙整 public.x_posts 的每日 X 上 AI 主題聚合與熱門貼文排行。',
  };
}

export default async function XAiDigestPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const windowParam = firstParam(params.window);
  const dateParam = firstParam(params.date);
  const topicParam = firstParam(params.topic);
  const limitParam = firstParam(params.limit);

  const result = await loadXAiDigest({
    window: windowParam,
    date: dateParam,
    topic: topicParam,
    limit: limitParam,
  });

  return (
    <XAiDigestView
      result={result}
      activeTopic={topicParam}
      activeLimit={limitParam}
    />
  );
}
