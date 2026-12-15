export function buildContentSecurityPolicy(options: {
  nonce: string;
  isProduction: boolean;
}) {
  const scriptSrc = [
    "'self'",
    `'nonce-${options.nonce}'`,
    "'strict-dynamic'",
    ...(options.isProduction ? [] : ["'unsafe-eval'"]),
  ].join(' ');
  const connectSrc = [
    "'self'",
    'https://*.supabase.co',
    'wss://*.supabase.co',
    ...(options.isProduction ? [] : [
      'http://127.0.0.1:*',
      'ws://127.0.0.1:*',
      'http://localhost:*',
      'ws://localhost:*',
    ]),
  ].join(' ');

  // A nonce makes browsers ignore 'unsafe-inline'. Production has no inline
  // styles, so it can use the nonce. The dev server injects <style> tags that
  // do not get that nonce, so development keeps 'unsafe-inline' and omits it.
  const styleSrc = options.isProduction
    ? `'self' 'nonce-${options.nonce}'`
    : "'self' 'unsafe-inline'";

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
