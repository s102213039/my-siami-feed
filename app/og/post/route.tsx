import { ImageResponse } from 'next/og';

export function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get('title') ?? '';
  const title = raw.replace(/\s+/g, ' ').trim().slice(0, 80) || '即時 X';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#080604',
          color: '#f4f1ee',
          padding: '64px',
        }}
      >
        <div style={{ display: 'flex', color: '#ff7447', fontSize: 28 }}>Siami Feed</div>
        <div style={{ display: 'flex', fontSize: 52, lineHeight: 1.3 }}>{title}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
