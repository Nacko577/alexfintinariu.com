'use client';

// Links to the home-page sections. Shown as a pill under the hero (SectionNav), and inside the
// header once that pill has scrolled away (see Header), highlighting the section being read.
import { useEffect, useState } from 'react';

export const SECTIONS = [
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'projects', label: 'Projects' },
];

export const SECTION_NAV_ID = 'section-nav';

/** Id of the section currently being read, or null (e.g. still in the hero). */
export function useActiveSection(enabled = true) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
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
  }, [enabled]);

  return active;
}

export function SectionLinks({ active }: { active: string | null }) {
  return (
    <>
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
    </>
  );
}

/** The pill under the hero. Scrolls with the page; the header takes over once it's gone. */
export default function SectionNav() {
  const active = useActiveSection();
  return (
    <nav id={SECTION_NAV_ID} className="section-nav container" aria-label="Page sections">
      <div className="section-bar">
        <SectionLinks active={active} />
      </div>
    </nav>
  );
}
