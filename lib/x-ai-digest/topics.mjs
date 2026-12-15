/**
 * @typedef {{ term: string; weight: number }} TopicKeyword
 * @typedef {{
 *   id: string;
 *   label: string;
 *   description: string;
 *   keywords: TopicKeyword[];
 * }} TopicDefinition
 */

/** @type {TopicDefinition[]} */
export const AI_TOPICS = [
  {
    id: 'models-releases',
    label: '基礎模型與新發佈',
    description: '前沿語言模型、推理模型發佈、版本更新與基準評測',
    keywords: [
      { term: 'gpt-5', weight: 3 },
      { term: 'gpt-4', weight: 2 },
      { term: 'chatgpt', weight: 2 },
      { term: 'openai', weight: 2 },
      { term: 'o1', weight: 2 },
      { term: 'o3', weight: 2 },
      { term: 'o4', weight: 2 },
      { term: 'claude', weight: 3 },
      { term: 'anthropic', weight: 2 },
      { term: 'sonnet', weight: 2 },
      { term: 'opus', weight: 2 },
      { term: 'gemini', weight: 3 },
      { term: 'grok', weight: 3 },
      { term: 'xai', weight: 2 },
      { term: 'frontier model', weight: 3 },
      { term: 'reasoning model', weight: 3 },
      { term: 'foundation model', weight: 3 },
      { term: 'llm', weight: 2 },
      { term: 'benchmark', weight: 2 },
      { term: '新模型', weight: 3 },
      { term: '模型發佈', weight: 3 },
      { term: '推理模型', weight: 3 },
      { term: '基礎模型', weight: 3 },
      { term: '旗艦模型', weight: 3 },
      { term: '評測', weight: 2 },
    ],
  },
  {
    id: 'agents-coding',
    label: 'AI Agent 與程式開發',
    description: '自主代理、程式開發助手、MCP 協定、工作流與工具呼叫',
    keywords: [
      { term: 'coding agent', weight: 4 },
      { term: 'claude code', weight: 4 },
      { term: 'model context protocol', weight: 4 },
      { term: 'agentic', weight: 3 },
      { term: 'agents', weight: 3 },
      { term: 'agent', weight: 3 },
      { term: 'codex', weight: 3 },
      { term: 'cursor', weight: 3 },
      { term: 'windsurf', weight: 3 },
      { term: 'copilot', weight: 2 },
      { term: 'devin', weight: 3 },
      { term: 'mcp', weight: 3 },
      { term: 'tool use', weight: 3 },
      { term: 'function calling', weight: 3 },
      { term: 'vibe coding', weight: 3 },
      { term: 'workflow', weight: 2 },
      { term: 'ide', weight: 2 },
      { term: '程式開發', weight: 3 },
      { term: '寫程式', weight: 3 },
      { term: '開發工具', weight: 2 },
      { term: '自動化工作流', weight: 3 },
      { term: '代理', weight: 2 },
    ],
  },
  {
    id: 'open-source-local',
    label: '開源模型與本地部署',
    description: '開源權重模型、量化微調、本機推論框架與社群生態',
    keywords: [
      { term: 'open weights', weight: 4 },
      { term: 'open-weights', weight: 4 },
      { term: 'local llm', weight: 4 },
      { term: 'open source', weight: 3 },
      { term: 'open-source', weight: 3 },
      { term: 'hugging face', weight: 3 },
      { term: 'huggingface', weight: 3 },
      { term: 'llama.cpp', weight: 3 },
      { term: 'llama', weight: 3 },
      { term: 'qwen', weight: 3 },
      { term: 'deepseek', weight: 3 },
      { term: 'mistral', weight: 3 },
      { term: 'gemma', weight: 3 },
      { term: 'phi-4', weight: 2 },
      { term: 'phi-3', weight: 2 },
      { term: 'ollama', weight: 3 },
      { term: 'vllm', weight: 3 },
      { term: 'gguf', weight: 3 },
      { term: 'lora', weight: 2 },
      { term: 'fine-tuning', weight: 3 },
      { term: 'finetune', weight: 3 },
      { term: '開源模型', weight: 4 },
      { term: '本地部署', weight: 4 },
      { term: '本機部署', weight: 4 },
      { term: '微調', weight: 3 },
      { term: '量化', weight: 2 },
      { term: '開源', weight: 2 },
    ],
  },
  {
    id: 'chips-infra',
    label: '算力晶片與基礎設施',
    description: 'AI GPU、ASIC 晶片、資料中心、推論加速與能源算力',
    keywords: [
      { term: 'nvidia', weight: 3 },
      { term: 'blackwell', weight: 3 },
      { term: 'gb200', weight: 3 },
      { term: 'b200', weight: 3 },
      { term: 'h200', weight: 3 },
      { term: 'h100', weight: 3 },
      { term: 'rubin', weight: 3 },
      { term: 'cuda', weight: 3 },
      { term: 'tpu', weight: 3 },
      { term: 'mi300', weight: 3 },
      { term: 'amd', weight: 2 },
      { term: 'tsmc', weight: 3 },
      { term: 'broadcom', weight: 2 },
      { term: 'asic', weight: 3 },
      { term: 'gpu', weight: 2 },
      { term: 'data center', weight: 3 },
      { term: 'datacenter', weight: 3 },
      { term: 'cluster', weight: 2 },
      { term: 'inference', weight: 2 },
      { term: 'compute', weight: 2 },
      { term: '算力', weight: 3 },
      { term: '晶片', weight: 3 },
      { term: '晶圓', weight: 2 },
      { term: '資料中心', weight: 3 },
      { term: '輝達', weight: 3 },
      { term: '台積電', weight: 3 },
      { term: '推論加速', weight: 3 },
    ],
  },
  {
    id: 'multimodal-creative',
    label: '多模態、影音與生成式創作',
    description: '圖像、影片、語音、3D 世界模型與即時多模態互動',
    keywords: [
      { term: 'text-to-video', weight: 4 },
      { term: 'text-to-image', weight: 4 },
      { term: 'image generation', weight: 3 },
      { term: 'video generation', weight: 3 },
      { term: 'stable diffusion', weight: 3 },
      { term: 'world model', weight: 3 },
      { term: 'multimodal', weight: 3 },
      { term: 'midjourney', weight: 3 },
      { term: 'sora', weight: 3 },
      { term: 'veo', weight: 3 },
      { term: 'runway', weight: 3 },
      { term: 'kling', weight: 3 },
      { term: 'flux', weight: 3 },
      { term: 'diffusion', weight: 2 },
      { term: 'whisper', weight: 3 },
      { term: 'tts', weight: 3 },
      { term: 'asr', weight: 2 },
      { term: 'voice', weight: 2 },
      { term: '文生影片', weight: 4 },
      { term: '影片生成', weight: 3 },
      { term: '多模態', weight: 3 },
      { term: '文生圖', weight: 3 },
      { term: '生圖', weight: 3 },
      { term: '語音', weight: 2 },
    ],
  },
  {
    id: 'research-papers',
    label: '論文研究與技術突破',
    description: 'arXiv 論文、模型架構創新、訓練方法與對齊評測',
    keywords: [
      { term: 'mixture of experts', weight: 4 },
      { term: 'scaling law', weight: 4 },
      { term: 'synthetic data', weight: 3 },
      { term: 'interpretability', weight: 3 },
      { term: 'transformer', weight: 3 },
      { term: 'alignment', weight: 3 },
      { term: 'arxiv', weight: 4 },
      { term: 'preprint', weight: 3 },
      { term: 'neurips', weight: 3 },
      { term: 'icml', weight: 3 },
      { term: 'iclr', weight: 3 },
      { term: 'paper', weight: 3 },
      { term: 'rlhf', weight: 3 },
      { term: 'rlvr', weight: 3 },
      { term: 'grpo', weight: 3 },
      { term: 'dpo', weight: 3 },
      { term: 'moe', weight: 3 },
      { term: 'rag', weight: 2 },
      { term: 'evals', weight: 2 },
      { term: '預訓練', weight: 3 },
      { term: '強化學習', weight: 3 },
      { term: '論文', weight: 3 },
      { term: '對齊', weight: 3 },
      { term: '架構', weight: 2 },
      { term: '研究', weight: 2 },
    ],
  },
  {
    id: 'industry-policy',
    label: '產業動態、融資與治理',
    description: 'AI 新創融資、併購合作、市場競爭、監管政策與版權安全',
    keywords: [
      { term: 'eu ai act', weight: 4 },
      { term: 'enterprise ai', weight: 3 },
      { term: 'ai safety', weight: 3 },
      { term: 'series a', weight: 3 },
      { term: 'series b', weight: 3 },
      { term: 'series c', weight: 3 },
      { term: 'acquisition', weight: 3 },
      { term: 'antitrust', weight: 3 },
      { term: 'regulation', weight: 3 },
      { term: 'copyright', weight: 3 },
      { term: 'valuation', weight: 3 },
      { term: 'funding', weight: 3 },
      { term: 'lawsuit', weight: 3 },
      { term: 'policy', weight: 3 },
      { term: 'partnership', weight: 2 },
      { term: 'acquire', weight: 2 },
      { term: 'raised', weight: 2 },
      { term: 'ipo', weight: 2 },
      { term: '融資', weight: 3 },
      { term: '估值', weight: 3 },
      { term: '併購', weight: 3 },
      { term: '監管', weight: 3 },
      { term: '法規', weight: 3 },
      { term: '版權', weight: 3 },
      { term: '商業化', weight: 3 },
      { term: '產業', weight: 2 },
    ],
  },
];

export const FALLBACK_TOPIC = {
  id: 'general-ai',
  label: '其他 AI 熱門討論',
  description: '未歸類到特定子主題的當日 AI 熱門貼文',
};

export const ALL_TOPIC_IDS = new Set([
  ...AI_TOPICS.map((topic) => topic.id),
  FALLBACK_TOPIC.id,
]);

const TOPIC_BY_ID = new Map(AI_TOPICS.map((topic) => [topic.id, topic]));

const GENERIC_FEED_TOPICS = new Set([
  'ai-latest',
  'ai-trending',
  'ai',
  'all',
  'general',
  'trending',
  'latest',
]);

export const HOT_WEIGHTS = {
  like: 1,
  repost: 3,
  reply: 2,
  quote: 2,
  view: 0.01,
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAsciiKeyword(term) {
  return /^[\x20-\x7e]+$/.test(term);
}

const COMPILED_TOPICS = AI_TOPICS.map((topic) => ({
  ...topic,
  matchers: topic.keywords.map((keyword) => ({
    term: keyword.term,
    weight: keyword.weight,
    asciiRegex: isAsciiKeyword(keyword.term)
      ? new RegExp(`(?<![a-z0-9])${escapeRegExp(keyword.term)}(?![a-z0-9])`, 'i')
      : null,
    lowerTerm: keyword.term.toLowerCase(),
  })),
}));

/**
 * @param {string} id
 * @returns {{ id: string; label: string; description: string } | null}
 */
export function getTopicMetadata(id) {
  if (id === FALLBACK_TOPIC.id) {
    return FALLBACK_TOPIC;
  }
  const found = TOPIC_BY_ID.get(id);
  if (!found) return null;
  return {
    id: found.id,
    label: found.label,
    description: found.description,
  };
}

/**
 * Classifies a post into one of AI_TOPICS or FALLBACK_TOPIC using keyword matching.
 * @param {{ text?: string | null; topic?: string | null }} post
 * @returns {{
 *   topicId: string;
 *   topicLabel: string;
 *   topicDescription: string;
 *   matchedKeywords: string[];
 *   score: number;
 * }}
 */
export function classifyPostTopic(post) {
  const rawText = typeof post?.text === 'string' ? post.text : '';
  const rawTopic = typeof post?.topic === 'string' ? post.topic.trim() : '';
  const normalizedRawTopic = rawTopic.toLowerCase();
  const hasSpecificRawTopic = rawTopic !== '' && !GENERIC_FEED_TOPICS.has(normalizedRawTopic);

  const searchableText = hasSpecificRawTopic
    ? `${rawText}\n${rawTopic}`
    : rawText;
  const lowerSearchable = searchableText.toLowerCase();

  let best = null;

  for (const topic of COMPILED_TOPICS) {
    let score = normalizedRawTopic === topic.id ? 3 : 0;
    const matchedKeywords = [];

    for (const matcher of topic.matchers) {
      const matched = matcher.asciiRegex
        ? matcher.asciiRegex.test(searchableText)
        : lowerSearchable.includes(matcher.lowerTerm);

      if (matched) {
        score += matcher.weight;
        matchedKeywords.push(matcher.term);
      }
    }

    if (score === 0) continue;

    if (
      !best
      || score > best.score
      || (score === best.score && matchedKeywords.length > best.matchedKeywords.length)
    ) {
      best = {
        topicId: topic.id,
        topicLabel: topic.label,
        topicDescription: topic.description,
        matchedKeywords,
        score,
      };
    }
  }

  if (best) return best;

  return {
    topicId: FALLBACK_TOPIC.id,
    topicLabel: FALLBACK_TOPIC.label,
    topicDescription: FALLBACK_TOPIC.description,
    matchedKeywords: [],
    score: 0,
  };
}

function nonNegativeNumber(value) {
  const parsed = Number(value ?? 0);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return parsed;
}

/**
 * Computes deterministic engagement score from like/repost/reply/quote/view counts.
 * @param {{
 *   like_count?: number | string | null;
 *   repost_count?: number | string | null;
 *   reply_count?: number | string | null;
 *   quote_count?: number | string | null;
 *   view_count?: number | string | null;
 * }} post
 * @returns {number}
 */
export function computeEngagementScore(post) {
  const raw = nonNegativeNumber(post?.like_count) * HOT_WEIGHTS.like
    + nonNegativeNumber(post?.repost_count) * HOT_WEIGHTS.repost
    + nonNegativeNumber(post?.reply_count) * HOT_WEIGHTS.reply
    + nonNegativeNumber(post?.quote_count) * HOT_WEIGHTS.quote
    + nonNegativeNumber(post?.view_count) * HOT_WEIGHTS.view;

  return Math.round(raw * 100) / 100;
}

/**
 * Uses numeric hot_score when present, otherwise falls back to engagement score.
 * @param {{
 *   hot_score?: number | string | null;
 *   like_count?: number | string | null;
 *   repost_count?: number | string | null;
 *   reply_count?: number | string | null;
 *   quote_count?: number | string | null;
 *   view_count?: number | string | null;
 * }} post
 * @returns {{ score: number; scoreSource: 'hot_score' | 'engagement'; engagementScore: number }}
 */
export function computeHeatScore(post) {
  const engagementScore = computeEngagementScore(post);
  const rawHot = post?.hot_score;

  if (rawHot !== null && rawHot !== undefined && String(rawHot).trim() !== '') {
    const parsedHot = Number(rawHot);
    if (Number.isFinite(parsedHot)) {
      return {
        score: Math.round(parsedHot * 100) / 100,
        scoreSource: 'hot_score',
        engagementScore,
      };
    }
  }

  return {
    score: engagementScore,
    scoreSource: 'engagement',
    engagementScore,
  };
}
