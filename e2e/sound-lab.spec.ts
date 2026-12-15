import { expect, test } from '@playwright/test';

test('keyboard, pan, recording, and drums respond to clicks', async ({ page }) => {
  await page.goto('/sound-lab');
  await expect(page.getByRole('heading', { name: '聲音實驗室' })).toBeVisible();

  const key = page.getByRole('button', { name: 'C4，鍵盤 A' });
  await page.getByRole('heading', { name: '鍵盤合成器' }).click();
  await page.keyboard.down('a');
  await expect(key).toHaveAttribute('aria-pressed', 'true');
  await expect(key).toHaveClass(/ffb199/);
  await page.keyboard.up('a');
  await expect(key).toHaveAttribute('aria-pressed', 'false');
  await expect(key).not.toHaveClass(/ffb199/);

  await key.dispatchEvent('pointerdown');
  await expect(key).toHaveClass(/ffb199/);
  await key.dispatchEvent('pointerup');
  await expect(key).not.toHaveClass(/ffb199/);

  const pan = page.getByRole('slider', { name: '左右位置' });
  await pan.fill('0.8');
  await expect(pan).toHaveValue('0.8');
  await page.getByRole('button', { name: '在這裡播放' }).click();
  await page.getByRole('button', { name: '掃到另一側' }).click();

  await page.getByRole('button', { name: '開始錄音' }).click();
  const stopRecord = page.getByRole('button', { name: '停止並下載 WAV' });
  await expect(stopRecord).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.waitForTimeout(400);
  await stopRecord.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('siami-lab.wav');

  const kick = page.getByRole('button', { name: 'Kick 第 1 步' });
  await expect(kick).toHaveAttribute('aria-pressed', 'true');
  await kick.click();
  await expect(kick).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('slider', { name: '鼓組速度 BPM' }).fill('120');
  await page.getByRole('checkbox', { name: '節拍器' }).uncheck();
  await page.getByRole('button', { name: '播放鼓組' }).click();
  await expect(page.getByRole('button', { name: '停止鼓組' })).toHaveAttribute('aria-pressed', 'true');
  await kick.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Kick 第 2 步' })).toBeFocused();
  await page.getByRole('button', { name: '停止鼓組' }).click();
  await expect(page.getByRole('button', { name: '播放鼓組' })).toBeVisible();
});

test('reduced motion does not chase the drum playhead', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sound-lab');
  await page.getByRole('button', { name: '播放鼓組' }).click();
  await expect(page.getByText('播放中。減少動態時不顯示跑動的拍點。')).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page.locator('[aria-current="step"]')).toHaveCount(0);
  await page.getByRole('button', { name: '停止鼓組' }).click();
});
