'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SECTION_NAV_ID, SectionLinks, useActiveSection } from './SectionNav';

type Theme = 'light' | 'dark';

// The saved theme is applied before first paint by the inline script in app/layout.tsx;
// this only handles switching. The toggle's icon is driven by CSS from html[data-theme],
// so the header can render on the server with no "pop-in" after hydration.
function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  // Match the mobile browser's address/status bar to the page background.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#fffaf3' : '#0b0a0d');
}

// Space taken by the fixed header; the in-page section pill counts as "gone" once it slides under it.
const HEADER_OFFSET_PX = 90;

/** True once the section pill under the hero has scrolled up out of view. */
function usePastSectionNav(enabled: boolean) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!enabled) return setPast(false);
    const el = document.getElementById(SECTION_NAV_ID);
    if (!el) return;
    // Hand over as soon as the pill starts sliding under the header (not fully visible + above it),
    // so the links are never half-hidden behind the header.
    const observer = new IntersectionObserver(
      ([e]) => setPast(e.intersectionRatio < 1 && e.boundingClientRect.top < HEADER_OFFSET_PX),
      { rootMargin: `-${HEADER_OFFSET_PX}px 0px 0px 0px`, threshold: [0, 1] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled]);
  return past;
}

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const showSections = usePastSectionNav(isHome);
  const activeSection = useActiveSection(isHome);

  const toggleTheme = () => {
    const next: Theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* storage blocked (private mode): theme still switches for this page view */
    }
  };

  const navLink = (href: string, label: string) => {
    const active = pathname === href;
    return (
      <Link href={href} className={`nav-link ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
        {label}
      </Link>
    );
  };

  return (
    <header className={`site-header ${showSections ? 'has-sections' : ''}`}>
      <div className="container">
        <Link href="/" className="site-title">alex.</Link>

        {/* Home page: section links move into the header once the pill under the hero scrolls away */}
        {isHome && (
          <nav
            className={`header-sections ${showSections ? 'visible' : ''}`}
            aria-label="Page sections"
            aria-hidden={!showSections}
          >
            <SectionLinks active={activeSection} />
          </nav>
        )}

        <nav className="main-nav" aria-label="Main">
          {navLink('/', 'Home')}
          {navLink('/teams', 'Teams')}
        </nav>

        <button
          id="theme-toggle"
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label="Toggle light / dark theme"
          title="Toggle light / dark theme"
        >
          {/* Moon (shown in dark theme) */}
          <svg className="theme-icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
          </svg>
          {/* Sun (shown in light theme) */}
          <svg className="theme-icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </button>
      </div>
    </header>
  );
}
