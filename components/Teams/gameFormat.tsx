'use client';

// Game formatting helpers and the theme-aware logo, shared by the team cards and the home-page teaser.
import { useEffect, useState } from 'react';
import type { Game } from '@/lib/teamTypes';

// Re-renders every `ms` so countdowns stay current.
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/**
 * False during server render and the first client render, true right after hydration.
 * Dates, times and countdowns depend on the visitor's timezone, which the server doesn't
 * know, so render them only once hydrated (avoids server/browser mismatches).
 */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}

// Uses the visitor's local calendar day: only call after hydration (see useHydrated).
export function isGameToday(game: Game | null, now = Date.now()) {
  return !!game && new Date(game.date).toDateString() === new Date(now).toDateString();
}

// Timezone-independent "playing soon", safe to use on the server (e.g. for sorting).
export function startsWithin(game: Game | null, hours: number, now = Date.now()) {
  if (!game) return false;
  const ms = Date.parse(game.date) - now;
  return ms > -3 * 3600_000 && ms < hours * 3600_000;
}

export function formatTime(game: Game) {
  return game.timeTbd ? 'TBD' : new Date(game.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatGameDate(game: Game, withTime = true) {
  const date = new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (!withTime) return date;
  return `${date} · ${game.timeTbd ? 'Time TBD' : formatTime(game)}`;
}

export function formatCountdown(game: Game, now: number) {
  const ms = Date.parse(game.date) - now;
  if (ms <= 0) return 'Starting soon';
  const mins = Math.floor(ms / 60_000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  if (game.timeTbd || days >= 7) return `in ${Math.max(days, 1)}d`;
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${mins % 60}m`;
  return `in ${mins}m`;
}

// Renders the dark-background variant too when there is one; CSS shows the one matching the theme.
export function TeamLogo({ src, srcDark }: { src?: string; srcDark?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  /* eslint-disable @next/next/no-img-element -- remote logos, tiny, no optimization needed */
  if (!srcDark) {
    return <img src={src} alt="" className="opp-logo" loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <>
      <img src={src} alt="" className="opp-logo logo-on-light" loading="lazy" onError={() => setFailed(true)} />
      <img src={srcDark} alt="" className="opp-logo logo-on-dark" loading="lazy" onError={() => setFailed(true)} />
    </>
  );
  /* eslint-enable @next/next/no-img-element */
}
