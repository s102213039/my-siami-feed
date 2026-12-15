const OTHER = { id: 'other', label: '其他' };

const RULES = [
  {
    id: 'zh-community',
    label: '中文圈',
    zh: ['中文', '繁體', '簡體', '台灣', '臺灣', '華語'],
    en: ['taiwan'],
  },
  {
    id: 'model-release',
    label: '模型發佈',
    zh: ['模型', '權重', '發佈', '參數'],
    en: ['checkpoint', 'weights', 'huggingface', 'gguf', 'qwen', 'llama', 'gemma', 'deepseek'],
  },
  {
    id: 'dev-tools',
    label: '開發工具',
    zh: ['工具', '開發'],
    en: ['sdk', 'cli', 'api', 'github', 'cursor', 'copilot', 'vllm', 'comfyui', 'langchain'],
  },
  {
    id: 'research',
    label: '研究',
    zh: ['論文', '研究', '實驗'],
    en: ['paper', 'arxiv', 'benchmark'],
  },
  {
    id: 'industry',
    label: '產業新聞',
    zh: ['融資', '收購', '公司', '產業', '新聞'],
    en: ['funding'],
  },
];

// Letter boundaries, not \b: "Qwen2" still counts, but "api" misses the middle of "tapir".
const EN_PATTERNS = RULES.map((rule) => rule.en.map((word) => new RegExp(`(?<![a-z])${word}(?![a-z])`)));

export const POST_CATEGORIES = [
  ...RULES.map(({ id, label }) => ({ id, label })),
  { ...OTHER },
];

function matches(rule, patterns, source) {
  if (rule.zh.some((word) => source.includes(word))) return true;
  return patterns.some((pattern) => pattern.test(source));
}

export function classifyPost(post) {
  const source = (typeof post === 'string'
    ? post
    : `${post?.text ?? ''}\n${post?.author_name ?? ''}`).toLowerCase();
  if (!source.trim()) return { ...OTHER };
  for (let index = 0; index < RULES.length; index += 1) {
    if (matches(RULES[index], EN_PATTERNS[index], source)) {
      const { id, label } = RULES[index];
      return { id, label };
    }
  }
  return { ...OTHER };
}
