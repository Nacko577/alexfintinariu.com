'use client';

// Pill bar under the hero linking to the home-page sections. Sticks below the header while
// scrolling and highlights the section currently being read.
import { useEffect, useState } from 'react';

const SECTIONS = [
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'projects', label: 'Projects' },
];

export default function SectionNav() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        // First section (in page order) crossing the reading line; none while still in the hero.
        setActive(SECTIONS.find((s) => visible.has(s.id))?.id ?? null);
      },
      // A thin "reading line" ~35% down the viewport: a section is current while it crosses it.
      { rootMargin: '-35% 0px -64% 0px' }
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="section-nav container" aria-label="Page sections">
      <div className="section-bar">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`section-chip ${active === s.id ? 'active' : ''}`}
            aria-current={active === s.id ? 'location' : undefined}
          >
            {s.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
