import { readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const staticDir = path.join(root, '.next', 'static');

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    const info = await stat(fullPath);
    return [{ path: path.relative(root, fullPath), bytes: info.size }];
  }));
  return files.flat();
}

const files = (await walk(staticDir))
  .filter((file) => file.path.endsWith('.js'))
  .sort((left, right) => right.bytes - left.bytes);

const total = files.reduce((sum, file) => sum + file.bytes, 0);
const format = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

const lines = [
  '# Bundle 大小（2026-12-15）',
  '',
  '數字來自 `next build` 之後的 `.next/static` JavaScript。這是建置產物，不是執行時下載量；瀏覽器只會載入該頁用到的 chunk。',
  '',
  '最大的 client chunk 原本是首頁。它靜態載入整包 `@supabase/supabase-js`，裡面含這頁用不到的 Auth、Storage、Functions。側欄與留言表單也跟首頁打在一起。',
  '',
  '## 前後',
  '',
  '| 階段 | JS 檔案數 | JS 合計 | 最大的應用 chunk |',
  '| --- | --- | --- | --- |',
  '| 原報告（Next 16.2.6） | 11 | 859.5 KB | 245.9 KB |',
  '| 升到 Next 16.5.1、尚未拆分 | 13 | 813.0 KB | 245.9 KB，內含 GoTrue 與 lucide |',
  `| 拆分之後 | ${files.length} | ${format(total)} | PostgREST 與 Realtime，目前清單裡約 95 KB 的那一個 |`,
  '',
  '瀏覽器 client 改走 `@supabase/postgrest-js` 與 `@supabase/realtime-js`。伺服器的 cron 與留言寫入仍用完整的 `@supabase/supabase-js`。歷史側欄與留言表單改成 `next/dynamic`，有資料或展開文章時才載入。',
  '',
  '## 目前的檔案',
  '',
  '| 檔案 | 大小 |',
  '| --- | --- |',
  ...files.map((file) => `| \`${file.path}\` | ${format(file.bytes)} |`),
  '',
];

await writeFile(path.join(root, 'docs', 'BUNDLE-20261215.md'), `${lines.join('\n')}\n`);
console.log(`wrote docs/BUNDLE-20261215.md (${format(total)} JS)`);
