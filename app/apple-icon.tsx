import { ImageResponse } from 'next/og';
import { loadFaviconFont, renderFavicon } from '@/lib/favicon';

// iPhone/iPad home-screen icon. Square corners: iOS applies its own rounded mask.
// Edge runtime: Next 14's Node image renderer breaks on Windows paths.
export const runtime = 'edge';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default async function AppleIcon() {
  return new ImageResponse(renderFavicon(size.width, false), { ...size, fonts: await loadFaviconFont() });
}
