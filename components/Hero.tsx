import { Suspense } from 'react';
import Image from 'next/image';
import TeamsTeaserServer from './TeamsTeaserServer';
import { TeamsTeaserSkeleton } from './TeamsTeaser';

// Icon-only social links (secondary to the Resume / GitHub buttons)
const socials = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/alex-fintinariu/', icon: '/linkedin.png' },
  { label: 'Instagram', href: 'https://www.instagram.com/alexfintinariu/', icon: '/instagram.png' },
  { label: 'Facebook', href: 'https://www.facebook.com/alex.fintinariu/', icon: '/facebook.png' },
  { label: 'Spotify', href: 'https://open.spotify.com/user/21notoxgpmsnmb5hffi32k2mq?si=600e970f8ebe4d15', icon: '/spotify.png' },
];

export default function Hero() {
  return (
    <section id="home" className="hero-section">
      <div className="container hero-container">
        <div className="hero-content">
          <h1 className="hero-title">
            Hi, I'm <span className="gradient-text">Alex.</span>
          </h1>
          <p className="hero-description">
            I'm a computer science graduate passionate about building software
            and learning. Welcome to my portfolio.
          </p>

          <div className="hero-actions">
            <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className="hero-btn social-link">
              <Image src="/resume.png" alt="" width={18} height={18} className="social-icon-img" />
              <span className="social-label">Resume</span>
            </a>
            <a href="https://github.com/Nacko577" target="_blank" rel="noopener noreferrer" className="hero-btn social-link">
              <Image src="/github.png" alt="" width={18} height={18} className="social-icon-img" />
              <span className="social-label">GitHub</span>
            </a>

            <span className="hero-actions-divider" aria-hidden="true" />

            {/* Grouped so the icons wrap to the next line together on narrow screens */}
            <div className="hero-socials">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-link"
                  aria-label={s.label}
                  title={s.label}
                >
                  <Image src={s.icon} alt="" width={18} height={18} className="social-icon-img" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <Suspense fallback={<TeamsTeaserSkeleton />}>
          <TeamsTeaserServer />
        </Suspense>
      </div>
    </section>
  );
}
