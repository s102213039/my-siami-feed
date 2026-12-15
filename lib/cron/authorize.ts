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
 * Production always requires CRON_SECRET. `x-vercel-cron` is not a credential.
 * Local runs without a secret stay open so the digest can be tried by hand.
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

  if (env.nodeEnv === 'production' && !secret) return false;

  if (secret) {
    return Boolean(authorization && matchesSecret(authorization, secret));
  }

  return true;
}
