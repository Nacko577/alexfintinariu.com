import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Hero from '@/components/Hero';
import Projects from '@/components/Projects';
import Experience from '@/components/Experience';
import Education from '@/components/Education';
import SectionNav from '@/components/SectionNav';

// Rendered per request: the hero's teams teaser reads live team data (from the 30s cache in
// lib/teamData). The rest of the page streams immediately; the teaser fills in via Suspense.
export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <SectionNav />
        <Experience />
        <Education />
        <Projects />
      </main>
      <Footer />
    </>
  );
}