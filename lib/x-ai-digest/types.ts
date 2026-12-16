export type DigestWindowMode = 'today' | '24h';

export interface ResolvedDigestWindow {
  mode: DigestWindowMode;
  dateKey: string;
  todayDateKey: string;
  label: string;
  startIso: string;
  endIso: string;
  endInclusive: boolean;
  prevDateKey: string | null;
  nextDateKey: string | null;
  isToday: boolean;
}

export interface RankedXPost {
  id: string;
  kind: string;
  parent_id: string | null;
  author_username: string | null;
  author_name: string | null;
  author_avatar_url: string | null;
  text: string;
  url: string | null;
  created_at: string | null;
  createdAtTaipei: string;
  like_count: number;
  repost_count: number;
  reply_count: number;
  quote_count: number;
  view_count: number | null;
  topic: string | null;
  hot_score: number | null;
  fetched_at: string | null;
  topicId: string;
  topicLabel: string;
  topicDescription: string;
  matchedKeywords: string[];
  heatScore: number;
  scoreSource: 'hot_score' | 'engagement';
  engagementScore: number;
}

export interface TopicDigestGroup {
  id: string;
  label: string;
  description: string;
  postCount: number;
  totalHeat: number;
  topHeat: number;
  totalLikes: number;
  totalReposts: number;
  totalReplies: number;
  totalQuotes: number;
  topKeywords: string[];
  posts: RankedXPost[];
}

export interface AvailableTopicSummary {
  id: string;
  label: string;
  description: string;
  postCount: number;
  totalHeat: number;
}

export interface DigestSummary {
  totalPosts: number;
  topicCount: number;
  totalLikes: number;
  totalReposts: number;
  totalReplies: number;
  totalQuotes: number;
  topTopic: { id: string; label: string } | null;
  latestPostAt: string | null;
}

export interface DigestErrorInfo {
  code:
    | 'INVALID_PARAMS'
    | 'CLIENT_UNAVAILABLE'
    | 'TABLE_NOT_READY'
    | 'PERMISSION_DENIED'
    | 'FETCH_FAILED';
  message: string;
}

export interface XAiDigestResult {
  ok: boolean;
  status: 'ok' | 'empty' | 'error' | 'invalid_params';
  httpStatus: 200 | 400 | 502;
  window: ResolvedDigestWindow | null;
  topics: TopicDigestGroup[];
  availableTopics: AvailableTopicSummary[];
  summary: DigestSummary;
  error: DigestErrorInfo | null;
  generatedAt: string;
}

export interface DigestQueryInput {
  window?: string | null;
  date?: string | null;
  topic?: string | null;
  limit?: number | string | null;
  fetchLimit?: number;
}
