import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  reporter: 'line',
  webServer: {
    command: 'NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=public-anon-placeholder npx next dev --port 3210',
    url: 'http://localhost:3210/sound-lab',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  use: {
    baseURL: 'http://localhost:3210',
    ...devices['Desktop Chrome'],
  },
});
