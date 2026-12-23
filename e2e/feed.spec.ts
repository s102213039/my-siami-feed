import { expect, test, type Page, type Route } from '@playwright/test';

const financeId = '11111111-1111-4111-8111-111111111111';
const shippingId = '22222222-2222-4222-8222-222222222222';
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

const categories = [
  { id: financeId, name: '金融', slug: 'finance', color_code: '#ff7447' },
  { id: shippingId, name: '航運', slug: 'shipping', color_code: '#88c0d0' },
];

const posts = [
  {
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
  },
  {
    id: '4f1bd4fe-4149-4096-8031-510b32932d1e',
    title: '航運運價回升',
    summary: '貨櫃輪摘要',
    content: '運價內容',
    detail: '運價連續上漲。',
    type: 'news',
    category_id: shippingId,
    created_at: taipeiNowIso(),
    source_url: 'https://example.com/shipping',
    categories: { name: '航運', color_code: '#88c0d0' },
  },
];

async function installMocks(page: Page) {
  await page.route('**/*', async (route: Route) => {
    const url = route.request().url();

    if (url.includes('/rest/v1/posts')) {
      await route.fulfill({ contentType: 'application/json', json: posts });
      return;
    }

    if (url.includes('/rest/v1/categories')) {
      await route.fulfill({ contentType: 'application/json', json: categories });
      return;
    }

    if (url.includes('/rest/v1/comments')) {
      await route.fulfill({ contentType: 'application/json', json: [] });
      return;
    }

    if (url.includes('/api/market-quotes')) {
      await route.fulfill({
        contentType: 'application/json',
        json: { quotes: [], updatedAt: '2026-12-15T00:00:00.000Z' },
      });
      return;
    }

    if (url.includes('/api/comments')) {
      await fulfillComments(route);
      return;
    }

    if (url.includes('supabase.co') || url.includes(':54321')) {
      await route.fulfill({ contentType: 'application/json', json: {} });
      return;
    }

    await route.continue();
  });
}

async function fulfillComments(route: Route) {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { postId?: string; authorName?: string; body?: string };
      await route.fulfill({
        status: 201,
        json: {
          comment: {
            id: '55555555-5555-4555-8555-555555555555',
            post_id: body.postId,
            author_name: body.authorName || '匿名訪客',
            body: body.body,
            ai_reply: '這是測試回覆',
            created_at: taipeiNowIso(),
          },
        },
      });
      return;
    }

    await route.fulfill({ json: { comments: [], hasMore: false } });
}

test.beforeEach(async ({ page }) => {
  await installMocks(page);
});

test('首頁、分類、文章與留言都使用 mock 資料', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /Siami Feed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '台積電法說重點' })).toBeVisible();
  await expect(page.getByRole('button', { name: '航運運價回升' })).toBeVisible();

  await page.getByRole('combobox', { name: '分類', exact: true }).selectOption(shippingId);
  await expect(page.getByRole('button', { name: '航運運價回升' })).toBeVisible();
  await expect(page.getByRole('button', { name: '台積電法說重點' })).toHaveCount(0);

  await page.getByRole('combobox', { name: '分類', exact: true }).selectOption('all');
  await page.getByRole('button', { name: '台積電法說重點' }).click();
  await expect(page.getByText('法說會提到資本支出。')).toBeVisible();

  await page.getByLabel('留言內容').fill('這則法說會後續呢');
  await page.getByRole('button', { name: '送出留言並取得 AI 回覆' }).click();
  await expect(page.getByText('這是測試回覆')).toBeVisible();
});

test.describe('行動版鍵盤', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('可用鍵盤搜尋並打開文章', async ({ page }) => {
    await page.goto('/');
    const search = page.getByLabel('搜尋新聞');
    await search.focus();
    await page.keyboard.type('台積電');
    await expect(page.getByRole('button', { name: '航運運價回升' })).toHaveCount(0);

    const story = page.getByRole('button', { name: '台積電法說重點' });
    await story.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('法說會提到資本支出。')).toBeVisible();
    await expect(page.getByLabel('留言內容')).toBeVisible();
  });
});

test('頁面與 realtime 沒有 CSP 錯誤', async ({ page }) => {
  const violations: string[] = [];
  await page.addInitScript(() => {
    window.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP_VIOLATION ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  page.on('console', (message) => {
    const text = message.text();
    if (text.includes('CSP_VIOLATION') || /content security policy/i.test(text)) {
      violations.push(text);
    }
  });
  const sockets: string[] = [];
  page.on('websocket', (socket) => {
    sockets.push(socket.url());
  });

  await page.goto('/');
  await expect(page.getByRole('button', { name: '台積電法說重點' })).toBeVisible();
  await expect.poll(() => sockets.some((url) => url.includes('/realtime/'))).toBe(true);
  expect(violations).toEqual([]);
});
