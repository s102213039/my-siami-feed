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
const top = files.slice(0, 15);
const format = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

const lines = [
  '# Bundle 大小（2026-12-15）',
  '',
  '數字來自 `next build` 之後的 `.next/static` JavaScript。這是建置產物，不是執行時下載量；瀏覽器只會載入該頁用到的 chunk。',
  '',
  `- JS 檔案數：${files.length}`,
  `- JS 合計：${format(total)}`,
  '',
  '| 檔案 | 大小 |',
  '| --- | --- |',
  ...top.map((file) => `| \`${file.path}\` | ${format(file.bytes)} |`),
  '',
];

await writeFile(path.join(root, 'docs', 'BUNDLE-20261215.md'), `${lines.join('\n')}\n`);
console.log(`wrote docs/BUNDLE-20261215.md (${format(total)} JS)`);
