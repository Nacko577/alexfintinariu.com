import { ImageResponse } from 'next/og';

// Edge runtime: Next 14's Node image renderer breaks on Windows paths (Invalid URL in @vercel/og).
export const runtime = 'edge';

// Preview image shown when the site link is shared (LinkedIn, iMessage, Slack, X…).
// Generated at build time by Next.js; mirrors the hero with the color-splash background.
export const alt = "Hi, I'm Alex. Alexandru Fîntînariu, full-stack developer";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const SPLASH = [
  'radial-gradient(circle at 8% 12%, rgba(255, 60, 150, 0.55) 0%, rgba(255, 60, 150, 0) 38%)',
  'radial-gradient(circle at 45% 0%, rgba(255, 205, 40, 0.45) 0%, rgba(255, 205, 40, 0) 34%)',
  'radial-gradient(circle at 92% 10%, rgba(60, 210, 100, 0.45) 0%, rgba(60, 210, 100, 0) 36%)',
  'radial-gradient(circle at 78% 70%, rgba(255, 130, 20, 0.45) 0%, rgba(255, 130, 20, 0) 40%)',
  'radial-gradient(circle at 15% 95%, rgba(40, 150, 255, 0.50) 0%, rgba(40, 150, 255, 0) 40%)',
  'radial-gradient(circle at 55% 105%, rgba(255, 50, 140, 0.40) 0%, rgba(255, 50, 140, 0) 34%)',
].join(', ');

export default async function OpengraphImage() {
  // Same typeface as the site (Geist), bundled from the geist package. Loaded per request,
  // not at module load, because the asset URL only resolves at request time.
  const [black, regular] = await Promise.all([
    fetch(new URL('../node_modules/geist/dist/fonts/geist-sans/Geist-Black.ttf', import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL('../node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf', import.meta.url)).then((r) => r.arrayBuffer()),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 96px',
          backgroundColor: '#0b0a0d',
          backgroundImage: SPLASH,
          color: '#f5f5f5',
          fontFamily: 'Geist',
        }}
      >
        <div style={{ display: 'flex', fontSize: 124, fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
          <span>Hi, I&apos;m</span>
          <span
            style={{
              marginLeft: 32,
              backgroundImage: 'linear-gradient(100deg, #7dd3fc 0%, #86efac 34%, #fde68a 66%, #f9a8d4 100%)',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Alex.
          </span>
        </div>
        <div style={{ display: 'flex', marginTop: 36, fontSize: 40, fontWeight: 400, color: '#d4d4d4' }}>
          Alexandru Fîntînariu · Full-stack developer
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Geist', data: black, weight: 900, style: 'normal' },
        { name: 'Geist', data: regular, weight: 400, style: 'normal' },
      ],
    }
  );
}
