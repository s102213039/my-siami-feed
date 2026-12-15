import { expect, test } from '@playwright/test';

async function openLiveX(page: import('@playwright/test').Page) {
  await page.goto('/');
  const tab = page.getByRole('button', { name: '即時 X' });
  await expect(async () => {
    if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.click();
    await expect(tab).toHaveAttribute('aria-pressed', 'true');
  }).toPass();
  await expect(page.getByRole('heading', { name: '即時 X' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '走勢' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '今日精選' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: '我的收藏' })).toBeVisible();
}

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(overflow).toBe(false);
}

test('desktop live feed, digest, shareable filters, and authors', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openLiveX(page);
  const save = page.getByRole('button', { name: '收藏', exact: true });
  if (await save.count()) {
    await save.first().click();
    await page.getByRole('checkbox', { name: '我的收藏' }).check();
    await expect(page.getByRole('button', { name: '取消收藏' }).first()).toBeVisible();
    await page.getByRole('checkbox', { name: '我的收藏' }).uncheck();
  }
  await page.getByLabel('主題', { exact: true }).selectOption('ai-latest');
  await expect(page).toHaveURL(/topic=ai-latest/);
  await page.getByLabel('搜尋貼文').fill('模型');
  await expect(page).toHaveURL(/q=/);
  await page.getByRole('link', { name: '作者排行' }).click();
  await expect(page.getByRole('heading', { name: '作者排行' })).toBeVisible();
  await page.getByRole('link', { name: '回到即時 X' }).click();
  await expect(page.getByRole('button', { name: '即時 X' })).toBeVisible();
  if (await page.getByText('文章內容').count()) {
    await expect(page.getByRole('region', { name: '相關 X 討論' }).first()).toBeVisible();
  }
});

test('mobile width keeps the live feed on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLiveX(page);
  await expectNoHorizontalOverflow(page);
  await page.getByLabel('主題', { exact: true }).selectOption('ai-trending');
  await expect(page).toHaveURL(/topic=ai-trending/);
  await page.getByRole('link', { name: '作者排行' }).click();
  await expect(page.getByRole('heading', { name: '作者排行' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('rss returns an xml feed', async ({ request }) => {
  const response = await request.get('/x/rss');
  expect([200, 503]).toContain(response.status());
  expect(response.headers()['content-type']).toContain('rss+xml');
  expect(await response.text()).toContain('<rss version="2.0">');
});

test('permalink, topic rss, and load more', async ({ page, request }) => {
  const missing = await page.goto('/x/does-not-exist');
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: '找不到貼文' })).toBeVisible();

  const og = await request.get('/og/post?title=模型');
  expect(og.ok()).toBe(true);
  expect(og.headers()['content-type']).toContain('image/');

  const topicRss = await request.get('/x/rss?topic=ai-trending');
  expect([200, 503]).toContain(topicRss.status());
  expect(topicRss.headers()['content-type']).toContain('rss+xml');
  expect(await topicRss.text()).toContain('<rss version="2.0">');

  await page.setViewportSize({ width: 1280, height: 800 });
  await openLiveX(page);
  const permalink = page.getByRole('link', { name: '永久連結' });
  if (await permalink.count()) {
    await permalink.first().click();
    await expect(page).toHaveURL(/\/x\//);
    await expect(page.getByRole('link', { name: '回到即時 X' })).toBeVisible();
  }
  await openLiveX(page);
  const more = page.getByRole('button', { name: '載入更多' });
  if (await more.count()) await more.click();
  await expect(page.getByRole('heading', { name: '即時 X' })).toBeVisible();
});

test('shortcuts, mute, and daily digest', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openLiveX(page);
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: '快捷鍵' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByLabel('靜音關鍵字').fill('廣告詞');
  await page.getByRole('button', { name: '加入關鍵字' }).click();
  await expect(page.getByRole('button', { name: '解除關鍵字 廣告詞' })).toBeVisible();
  await page.getByLabel('靜音作者').fill('spammer');
  await page.getByRole('button', { name: '加入作者' }).click();
  await expect(page.getByRole('button', { name: '解除作者 spammer' })).toBeVisible();

  await page.getByRole('link', { name: '當日摘要' }).click();
  await expect(page).toHaveURL(/\/x\/digest\/\d{4}-\d{2}-\d{2}/);
  await expect(page.getByRole('heading', { name: /每日摘要/ })).toBeVisible();
  await expect(page).toHaveTitle(/每日摘要/);

  const missing = await page.goto('/x/digest/2026-02-31');
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: '找不到摘要' })).toBeVisible();
});
