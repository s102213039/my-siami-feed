export type PostType = 'news' | 'message';

export interface Post {
  id: string;
  title: string;
  summary: string;
  content?: string;
  detail?: string;
  type: PostType;
  category_id?: string;
  category_slug?: string;
  category_name: string;
  category_color: string;
  created_at: string;
  source_url?: string;
  image_url?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  color_code: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author_name: string;
  body: string;
  ai_reply: string;
  created_at: string;
}

export interface SupabasePostRow {
  id: string;
  category_id: string | null;
  title: string;
  summary: string;
  content: string | null;
  detail: string | null;
  type: PostType;
  created_at: string;
  source_url: string | null;
  image_url: string | null;
  categories:
    | {
        name: string;
        slug?: string;
        color_code: string;
      }
    | {
        name: string;
        slug?: string;
        color_code: string;
      }[]
    | null;
}

export interface XPost {
  id: string;
  kind: 'post' | 'reply';
  parent_id: string | null;
  author_username: string | null;
  author_name: string | null;
  author_avatar_url: string | null;
  text: string;
  url: string | null;
  created_at: string | null;
  like_count: number;
  repost_count: number;
  reply_count: number;
  quote_count: number;
  view_count: number | null;
  topic: string | null;
  hot_score: number | null;
  fetched_at: string | null;
}
