import { beforeEach, describe, expect, it, vi } from 'vitest';

const runTaiwanStockNewsDigest = vi.fn();

vi.mock('@/lib/news/taiwanStockNews', () => ({
  runTaiwanStockNewsDigest: (...args: unknown[]) => runTaiwanStockNewsDigest(...args),
}));

const { GET, dynamic } = await import('@/app/api/cron/taiwan-stock-news/route');
const fetchNews = await import('@/app/api/cron/fetch-news/route');

const digest = {
  inserted: 1,
  skipped: 0,
  candidates: 1,
  dryRun: false,
  usedAi: false,
  hermesLegacyCandidates: 1,
};

describe('taiwan stock news cron', () => {
  beforeEach(() => {
    runTaiwanStockNewsDigest.mockReset();
    vi.stubEnv('CRON_SECRET', 'top-secret');
    vi.stubEnv('NODE_ENV', 'production');
  });

  it('rejects a request without the secret', async () => {
    const response = await GET(new Request('http://localhost/api/cron/taiwan-stock-news', {
      headers: { 'x-vercel-cron': '1' },
    }));

    expect(response.status).toBe(401);
    expect(runTaiwanStockNewsDigest).not.toHaveBeenCalled();
  });

  it('runs a dry digest and hides failures', async () => {
    runTaiwanStockNewsDigest.mockResolvedValueOnce({ ...digest, dryRun: true, inserted: 0 });

    const ok = await GET(new Request('http://localhost/api/cron/taiwan-stock-news?dryRun=1', {
      headers: { authorization: 'Bearer top-secret' },
    }));
    expect(dynamic).toBe('force-dynamic');
    expect(fetchNews.dynamic).toBe('force-dynamic');
    expect(ok.status).toBe(200);
    expect(ok.headers.get('cache-control')).toContain('no-store');
    expect(runTaiwanStockNewsDigest).toHaveBeenCalledWith(true);

    runTaiwanStockNewsDigest.mockRejectedValueOnce(new Error('db down'));
    const failed = await GET(new Request('http://localhost/api/cron/taiwan-stock-news', {
      headers: { authorization: 'Bearer top-secret' },
    }));
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({
      error: { code: 'CRON_FAILED', message: 'Cron failed' },
    });
  });

  it('rejects a dryRun value other than 1', async () => {
    const response = await GET(new Request('http://localhost/api/cron/taiwan-stock-news?dryRun=no', {
      headers: { authorization: 'Bearer top-secret' },
    }));
    expect(response.status).toBe(400);
    expect(runTaiwanStockNewsDigest).not.toHaveBeenCalled();
  });
});
