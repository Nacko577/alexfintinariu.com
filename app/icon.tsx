import { ImageResponse } from 'next/og';
import { loadFaviconFont, renderFavicon } from '@/lib/favicon';

// Browser-tab icon. 64px so it stays crisp on high-DPI screens (browsers scale it down).
// Edge runtime: Next 14's Node image renderer breaks on Windows paths.
export const runtime = 'edge';
export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default async function Icon() {
  return new ImageResponse(renderFavicon(size.width), { ...size, fonts: await loadFaviconFont() });
}
