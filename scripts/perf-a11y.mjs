import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 3013;
const baseURL = `http://127.0.0.1:${port}`;

function taipeiNowIso() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const read = (type) => parts.find((part) => part.type === type)?.value ?? '00';
  return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:${read('minute')}:${read('second')}+08:00`;
}

const posts = [{
  id: '3f1bd4fe-4149-4096-8031-510b32932d1e',
  title: '台積電法說重點',
  summary: '權值股摘要',
  content: 'AI 整理內容',
  detail: '法說會提到資本支出。',
  type: 'news',
  category_id: '11111111-1111-4111-8111-111111111111',
  created_at: taipeiNowIso(),
  source_url: 'https://example.com/tsmc',
  categories: { name: '金融', color_code: '#ff7447' },
  comments: [{ count: 0 }],
}];

function startServer() {
  const child = spawn('npx', ['next', 'dev', '--port', String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
    },
    stdio: 'ignore',
  });

  return child;
}

async function waitForServer() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseURL);
      if (response.ok || response.status < 500) return;
    } catch {
      // server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('dev server did not start');
}

async function audit(page) {
  return page.evaluate(() => {
    const problems = [];
    const unnamed = [...document.querySelectorAll('button, a, input, textarea, select')].filter((element) => {
      const name = element.getAttribute('aria-label')
        || element.getAttribute('alt')
        || element.textContent?.replace(/\s+/g, ' ').trim()
        || element.getAttribute('placeholder');
      const labelled = element.id && document.querySelector(`label[for="${element.id}"]`);
      return !name && !labelled;
    });
    if (unnamed.length > 0) {
      problems.push(`${unnamed.length} 個控制項沒有可及名稱`);
    }
    const images = [...document.querySelectorAll('img')].filter((image) => !image.hasAttribute('alt'));
    if (images.length > 0) problems.push(`${images.length} 張圖片沒有 alt`);
    if (!document.documentElement.lang) problems.push('html 沒有 lang');
    if (!document.querySelector('h1')) problems.push('沒有 h1');
    return {
      problems,
      nodes: document.querySelectorAll('*').length,
      buttons: document.querySelectorAll('button').length,
    };
  });
}

const server = startServer();

try {
  await waitForServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.includes('/rest/v1/posts')) {
      await route.fulfill({ json: posts });
      return;
    }
    if (url.includes('/rest/v1/categories')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.includes('/rest/v1/comments') || url.includes(':54321')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.includes('/api/market-quotes')) {
      await route.fulfill({ json: { quotes: [], updatedAt: new Date().toISOString() } });
      return;
    }
    if (url.includes('/api/comments')) {
      await route.fulfill({ json: { comments: [], hasMore: false } });
      return;
    }
    await route.continue();
  });

  const started = Date.now();
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '台積電法說重點' }).waitFor();
  const elapsed = Date.now() - started;
  const navigation = await page.evaluate(() => {
    const entry = performance.getEntriesByType('navigation')[0];
    if (!entry) return null;
    return {
      domContentLoaded: Math.round(entry.domContentLoadedEventEnd),
      load: Math.round(entry.loadEventEnd),
      transfer: entry.transferSize,
    };
  });
  const a11y = await audit(page);
  await browser.close();

  const lines = [
    '# 效能與無障礙檢查（2026-12-15）',
    '',
    '這不是 Lighthouse 雲端分數。腳本 `npm run perf` 在本機用 Playwright 打開 mock 過的首頁，量導覽時間，並檢查可及名稱、圖片 alt、語言與 h1。沒有呼叫付費 API，也沒有連正式資料庫。',
    '',
    '## 結果',
    '',
    `- 從開啟到新聞標題出現：${elapsed} ms`,
    `- DOMContentLoaded：${navigation?.domContentLoaded ?? '無'} ms`,
    `- load：${navigation?.load ?? '無'} ms`,
    `- 導覽 transferSize：${navigation?.transfer ?? '無'} bytes`,
    `- DOM 節點：${a11y.nodes}`,
    `- 按鈕：${a11y.buttons}`,
    '',
    '## 無障礙',
    '',
    a11y.problems.length === 0
      ? '- 這次自動檢查沒有發現未命名控制項、缺 alt、缺 lang 或缺 h1。'
      : a11y.problems.map((problem) => `- ${problem}`).join('\n'),
    '',
    '## 已對應的修正',
    '',
    '- 貼文每次只取 20 篇，留言數用 `comments(count)`，不再下載全部留言 id。',
    '- 行情橫向捲動區可以鍵盤聚焦。',
    '- 路由錯誤頁與新聞區錯誤邊界會在離線時說明沒有網路。',
    '',
  ];

  await mkdir(path.join(root, 'docs'), { recursive: true });
  await writeFile(path.join(root, 'docs', 'PERF-20261215.md'), `${lines.join('\n')}\n`);
  console.log(`wrote docs/PERF-20261215.md in ${elapsed} ms`);
} finally {
  server.kill('SIGTERM');
}
