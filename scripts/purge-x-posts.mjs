// 呼叫 public.purge_old_x_posts()，刪除 created_at（沒有則用 fetched_at）早於 7 天的列。
// 需先套用 supabase/migrations/20261215_x_posts_purge.sql。不會呼叫 X API。

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('需要環境變數 SUPABASE_URL 與 SUPABASE_SERVICE_ROLE_KEY');
  }

  const endpoint = `${url.replace(/\/$/, '')}/rest/v1/rpc/purge_old_x_posts`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ retention: '7 days' }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`清除失敗 (${response.status})：${body.slice(0, 500)}`);
  }

  const deleted = await response.json();
  console.log(`deleted=${deleted}`);
}

const invokedDirectly = process.argv[1] && process.argv[1].endsWith('purge-x-posts.mjs');
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
