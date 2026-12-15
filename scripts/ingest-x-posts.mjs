import { readFileSync } from 'node:fs';
import { mapTweetBatch } from '../lib/x/mapXPost.mjs';

const CHUNK_SIZE = 100;

function parseArgs(argv) {
  let topic = '';
  let file = '';

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') return { help: true, topic, file };
    if (arg === '--topic') {
      topic = argv[index + 1] ?? '';
      index += 1;
      continue;
    }
    if (arg.startsWith('--topic=')) {
      topic = arg.slice('--topic='.length);
      continue;
    }
    if (arg === '--file') {
      file = argv[index + 1] ?? '';
      index += 1;
      continue;
    }
    if (arg.startsWith('--file=')) {
      file = arg.slice('--file='.length);
      continue;
    }
    throw new Error(`未知參數：${arg}`);
  }

  return { help: false, topic, file };
}

function printHelp() {
  console.log(`用法：
  node scripts/ingest-x-posts.mjs --topic <主題> [--file <json>]

從檔案或 stdin 讀取 JSON 陣列，或含 data / includes.users 的 X API v2 回應。
用 SUPABASE_URL 與 SUPABASE_SERVICE_ROLE_KEY 對 public.x_posts 做 upsert。
這個腳本不會呼叫 X API。`);
}

async function readInput(file) {
  if (file) return readFileSync(file, 'utf8');
  if (process.stdin.isTTY) {
    throw new Error('沒有 --file，也沒有 stdin 資料');
  }
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function upsertRows(url, key, rows) {
  const endpoint = `${url.replace(/\/$/, '')}/rest/v1/x_posts`;

  for (let index = 0; index < rows.length; index += CHUNK_SIZE) {
    const chunk = rows.slice(index, index + CHUNK_SIZE);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(chunk),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Supabase upsert 失敗 (${response.status})：${body.slice(0, 500)}`);
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }
  if (!args.topic.trim()) {
    throw new Error('請用 --topic 指定主題，例如 ai-latest 或 ai-trending');
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('需要環境變數 SUPABASE_URL 與 SUPABASE_SERVICE_ROLE_KEY');
  }

  const raw = await readInput(args.file);
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error('輸入不是合法 JSON');
  }

  const { rows, skipped } = mapTweetBatch(payload, { topic: args.topic.trim() });
  if (rows.length > 0) await upsertRows(url, key, rows);
  console.log(`upserted=${rows.length} skipped=${skipped.length}`);
}

const invokedDirectly = process.argv[1] && process.argv[1].endsWith('ingest-x-posts.mjs');
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
