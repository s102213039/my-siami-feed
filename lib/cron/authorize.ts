import { timingSafeEqual } from 'node:crypto';

type CronEnv = {
  cronSecret?: string;
  nodeEnv?: string;
};

function matchesSecret(authorization: string, secret: string) {
  const provided = Buffer.from(authorization);

  return [secret, `Bearer ${secret}`].some((candidate) => {
    const expected = Buffer.from(candidate);
    return provided.length === expected.length && timingSafeEqual(provided, expected);
  });
}

/**
 * Production callers must send CRON_SECRET when it is configured.
 * `x-vercel-cron` alone is spoofable, so it cannot override a configured secret.
 * When the secret is unset, non-production stays open for local runs, and
 * production still accepts the header so an existing Vercel cron without the
 * env var does not stop. Set CRON_SECRET in production and this header path closes.
 */
export function isCronRequestAuthorized(
  headers: Pick<Headers, 'get'>,
  env: CronEnv = {
    cronSecret: process.env.CRON_SECRET,
    nodeEnv: process.env.NODE_ENV,
  },
) {
  const secret = env.cronSecret?.trim();
  const authorization = headers.get('authorization')?.trim();

  if (secret) {
    return Boolean(authorization && matchesSecret(authorization, secret));
  }

  if (headers.get('x-vercel-cron') === '1') {
    return true;
  }

  return env.nodeEnv !== 'production';
}
