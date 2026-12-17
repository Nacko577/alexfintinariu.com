import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Analytics } from "@vercel/analytics/next";
import "../styles/globals.css";
import "../styles/teams.css";

// Absolute base for share-preview URLs. On Vercel, falls back to the production domain.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://www.fintinariualex.com");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Alexandru Fîntînariu",
  description: "Full-stack developer building reliable systems.",
  openGraph: {
    type: "website",
    title: "Alexandru Fîntînariu",
    description: "Full-stack developer building reliable systems.",
    siteName: "Alexandru Fîntînariu",
  },
  twitter: {
    card: "summary_large_image",
    title: "Alexandru Fîntînariu",
    description: "Full-stack developer building reliable systems.",
  },
};

// Mobile browser bar color starts on the dark default; Header and the theme script update it.
// (Auto-dark opt-out is the CSS `color-scheme` in globals.css.)
export const viewport: Viewport = {
  themeColor: "#0b0a0d",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: the script below may change data-theme before React hydrates.
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint, so light-mode visitors don't see a dark flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#fffaf3':'#0b0a0d')}}catch(e){}`,
          }}
        />
      </head>
      <body className={`${GeistSans.className} antialiased`}>
        {children}
        {/* Vercel Web Analytics: page views + visitors (cookie-free). Only reports from Vercel deployments. */}
        <Analytics />
      </body>
    </html>
  );
}