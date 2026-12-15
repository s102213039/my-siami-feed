import { expect, test } from '@playwright/test';

test('audio settings keep volume, site mute, and cue switch', async ({ page }) => {
  await page.goto('/sound-lab');
  await page.getByRole('button', { name: '設定' }).click();
  const cues = page.getByRole('checkbox', { name: '音效開關' });
  const siteMute = page.getByRole('checkbox', { name: '全站靜音' });
  const volume = page.getByRole('slider', { name: '主音量' });
  await expect(cues).not.toBeChecked();
  await cues.check();
  await expect(page.getByRole('button', { name: '音效 開' })).toBeVisible();
  await siteMute.check();
  await volume.fill('0.2');
  await page.reload();
  await page.getByRole('button', { name: '設定' }).click();
  await expect(cues).toBeChecked();
  await expect(siteMute).toBeChecked();
  await expect(volume).toHaveValue('0.2');
});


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
  await expect(page.locator('[data-visual="static"]')).toBeVisible();
  await expect(page.getByLabel('頻譜')).toBeVisible();
  await expect(page.getByText('減少動態時只畫一張靜態圖，不會一直更新。')).toBeVisible();
});

test('a shared drum url and presets change the grid', async ({ page }) => {
  await page.goto('/sound-lab?beat=08001000400040004000');
  await expect(page.getByRole('slider', { name: '鼓組速度 BPM' })).toHaveValue('80');
  await expect(page.getByRole('button', { name: 'Kick 第 1 步' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Hat 第 5 步' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Kick 第 5 步' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '反拍' }).click();
  await expect(page).toHaveURL(/beat=1001/);
  await expect(page.getByRole('button', { name: 'Snare 第 5 步' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Kick 第 5 步' })).toHaveAttribute('aria-pressed', 'false');
});

test('a stored drum pattern loads when the url has none', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('siami-feed-drum', '08001000400040004000');
  });
  await page.goto('/sound-lab');
  await expect(page.getByRole('slider', { name: '鼓組速度 BPM' })).toHaveValue('80');
  await expect(page.getByRole('button', { name: 'Hat 第 5 步' })).toHaveAttribute('aria-pressed', 'true');
});

test('midi control hides when the browser has no api', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto('/sound-lab');
  await expect(page.getByRole('button', { name: '連接 MIDI' })).toHaveCount(0);
});

test('a midi note lights the matching keyboard key', async ({ page }) => {
  await page.addInitScript(() => {
    const input = {
      onmidimessage: null as null | ((event: { data: Uint8Array }) => void),
    };
    (window as unknown as { __midi: typeof input }).__midi = input;
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', {
      configurable: true,
      value: () => Promise.resolve({
        inputs: { values: () => [input].values() },
      }),
    });
  });
  await page.goto('/sound-lab');
  await page.getByRole('button', { name: '連接 MIDI' }).click();
  await expect(page.getByRole('button', { name: 'MIDI 已連接' })).toBeVisible();
  await page.evaluate(() => {
    const input = (window as unknown as {
      __midi: { onmidimessage: ((event: { data: Uint8Array }) => void) | null };
    }).__midi;
    input.onmidimessage?.({ data: new Uint8Array([0x90, 60, 40]) });
  });
  await expect(page.getByRole('button', { name: 'C4，鍵盤 A' })).toHaveAttribute('aria-pressed', 'true');
});
