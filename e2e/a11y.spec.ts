import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const financeId = '11111111-1111-4111-8111-111111111111';
const postId = '3f1bd4fe-4149-4096-8031-510b32932d1e';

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
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? '00';
  return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:${read('minute')}:${read('second')}+08:00`;
}

const posts = [{
  id: postId,
  title: '台積電法說重點',
  summary: '權值股摘要',
  content: 'AI 整理內容',
  detail: '法說會提到資本支出。',
  type: 'news',
  category_id: financeId,
  created_at: taipeiNowIso(),
  source_url: 'https://example.com/tsmc',
  categories: { name: '金融', color_code: '#ff7447' },
}];

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.includes('/rest/v1/posts')) {
      await route.fulfill({ json: posts });
      return;
    }
    if (url.includes('/rest/v1/categories')) {
      await route.fulfill({ json: [{ id: financeId, name: '金融', slug: 'finance', color_code: '#ff7447' }] });
      return;
    }
    if (url.includes('/rest/v1/comments') || url.includes(':54321') || url.includes('supabase.co')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.includes('/api/market-quotes')) {
      await route.fulfill({ json: { quotes: [], updatedAt: '2026-12-15T00:00:00.000Z' } });
      return;
    }
    if (url.includes('/api/comments')) {
      await route.fulfill({ json: { comments: [], hasMore: false } });
      return;
    }
    await route.continue();
  });
});

async function expectNoSeriousViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((violation) =>
    violation.impact === 'serious' || violation.impact === 'critical'
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
}

test('首頁沒有嚴重的無障礙問題', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: '台積電法說重點' })).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('展開文章後沒有嚴重的無障礙問題', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '台積電法說重點' }).click();
  await expect(page.getByText('法說會提到資本支出。')).toBeVisible();
  await expectNoSeriousViolations(page);
});
