// Site icon ("AF" + splash-gradient bar), rendered with next/og so it uses the site's Geist font.
// Used by app/icon.tsx (browser tab) and app/apple-icon.tsx (phone home screen).

const PASTEL = 'linear-gradient(100deg, #7dd3fc 0%, #86efac 34%, #fde68a 66%, #f9a8d4 100%)';

/** Geist Black, bundled from the geist package. Call at request time (asset URL resolves then). */
export async function loadFaviconFont() {
  const data = await fetch(
    new URL('../node_modules/geist/dist/fonts/geist-sans/Geist-Black.ttf', import.meta.url)
  ).then((r) => r.arrayBuffer());
  return [{ name: 'Geist', data, weight: 900 as const, style: 'normal' as const }];
}

/**
 * @param rounded false for the Apple icon: iOS applies its own rounded mask.
 */
export function renderFavicon(size: number, rounded = true) {
  const s = size;
  return (
    <div
      style={{
        width: s,
        height: s,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: rounded ? s * 0.22 : 0,
        backgroundColor: '#0b0a0d',
        color: '#f5f5f5',
        fontFamily: 'Geist',
        fontWeight: 900,
        fontSize: s * 0.5,
        letterSpacing: -s * 0.03,
      }}
    >
      <span style={{ lineHeight: 1 }}>AF</span>
      <div style={{ width: s * 0.42, height: Math.max(2, s * 0.07), marginTop: s * 0.06, borderRadius: s, backgroundImage: PASTEL }} />
    </div>
  );
}
