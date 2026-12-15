import { expect, test } from '@playwright/test';

async function openLiveX(page: import('@playwright/test').Page) {
  await page.goto('/');
  const tab = page.getByRole('button', { name: '即時 X' });
  await expect(async () => {
    if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.click();
    await expect(tab).toHaveAttribute('aria-pressed', 'true');
  }).toPass();
  await expect(page.getByRole('heading', { name: '即時 X' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '今日精選' })).toBeVisible();
}

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(overflow).toBe(false);
}

test('desktop live feed, digest, shareable filters, and authors', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openLiveX(page);
  await page.getByLabel('主題').selectOption('ai-latest');
  await expect(page).toHaveURL(/topic=ai-latest/);
  await page.getByLabel('搜尋貼文').fill('模型');
  await expect(page).toHaveURL(/q=/);
  await page.getByRole('link', { name: '作者排行' }).click();
  await expect(page.getByRole('heading', { name: '作者排行' })).toBeVisible();
  await page.getByRole('link', { name: '回到即時 X' }).click();
  await expect(page.getByRole('button', { name: '即時 X' })).toBeVisible();
});

test('mobile width keeps the live feed on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLiveX(page);
  await expectNoHorizontalOverflow(page);
  await page.getByLabel('主題').selectOption('ai-trending');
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
