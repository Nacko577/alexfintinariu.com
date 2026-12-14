'use client';

// Compact "what's next for my teams" card for the home-page hero. Links through to /teams.
// Server-rendered with data (see TeamsTeaserServer); refreshes itself in the browser while a game is live.
import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { loadTeam } from '@/lib/teams';
import { teamsConfig, TeamConfig } from '@/lib/teamsConfig';
import type { Game, TeamData } from '@/lib/teamTypes';
import { TeamLogo, formatCountdown, useHydrated, useNow } from '@/components/Teams/gameFormat';

const LIVE_REFRESH_MS = 60_000;

export type TeaserRow = { team: TeamConfig; data: TeamData };

// Live games first, then soonest upcoming, then teams with nothing scheduled.
function sortKey({ data }: TeaserRow) {
  if (data.liveGame) return -1;
  return data.nextGame ? Date.parse(data.nextGame.date) : Number.MAX_SAFE_INTEGER;
}

function shortDate(game: Game) {
  return new Date(game.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function Status({ data, now, hydrated }: { data: TeamData; now: number; hydrated: boolean }) {
  const live = data.liveGame;
  if (live) {
    return (
      <span className="teaser-status live">
        <span className="teaser-live-dot" aria-hidden="true" />
        <span className="visually-hidden">Live: </span>
        {live.teamScore ?? 0}–{live.opponentScore ?? 0}
      </span>
    );
  }
  const next = data.nextGame;
  if (!next) return <span className="teaser-status muted">No games</span>;
  // Countdown/date use the visitor's clock and timezone: render once hydrated (keeps the pill's size meanwhile).
  if (!hydrated) return <span className="teaser-status">…</span>;
  const days = (Date.parse(next.date) - now) / 86_400_000;
  return <span className="teaser-status">{days < 7 ? formatCountdown(next, now) : shortDate(next)}</span>;
}

function TeaserFrame({ children }: { children: React.ReactNode }) {
  return (
    <aside className="teams-teaser" aria-label="My teams">
      <div className="teaser-head">
        <span className="teaser-title">My teams</span>
        <Link href="/teams" className="teaser-all">
          See all <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ul className="teaser-list">{children}</ul>
    </aside>
  );
}

/** Placeholder shown while the server streams in the real data. */
export function TeamsTeaserSkeleton() {
  return (
    <TeaserFrame>
      {teamsConfig.map((t) => (
        <li key={t.id} className="teaser-row" aria-hidden="true">
          <div className="skeleton teaser-skeleton-logo" />
          <div className="teaser-main">
            <div className="skeleton teaser-skeleton-line" />
            <div className="skeleton teaser-skeleton-line short" />
          </div>
        </li>
      ))}
    </TeaserFrame>
  );
}

export default function TeamsTeaser({ initialRows }: { initialRows: TeaserRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const now = useNow();
  const hydrated = useHydrated();
  const sorted = useMemo(() => [...rows].sort((a, b) => sortKey(a) - sortKey(b)), [rows]);

  // Keep live scores fresh while anything is live.
  const anyLive = rows.some((r) => r.data.liveGame);
  useEffect(() => {
    if (!anyLive) return;
    const t = setInterval(async () => {
      const results = await Promise.allSettled(teamsConfig.map((tc) => loadTeam(tc.route)));
      const fresh: TeaserRow[] = [];
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') fresh.push({ team: teamsConfig[i], data: r.value });
      });
      if (fresh.length) setRows(fresh);
    }, LIVE_REFRESH_MS);
    return () => clearInterval(t);
  }, [anyLive]);

  // Every team failed to load: leave the hero clean rather than show an empty box.
  if (rows.length === 0) return null;

  return (
    <TeaserFrame>
      {sorted.map(({ team, data }) => {
        const game = data.liveGame ?? data.nextGame;
        return (
          <li key={team.id}>
            <Link href="/teams" className="teaser-row">
              <Image src={team.icon} alt="" width={36} height={36} unoptimized className="teaser-logo" />
              <span className="teaser-main">
                <span className="teaser-team">{team.shortName}</span>
                <span className="teaser-matchup">
                  {game ? (
                    <>
                      {game.isHome ? 'vs' : '@'}
                      <TeamLogo src={game.opponent.logo} srcDark={game.opponent.logoDark} />
                      {game.opponent.shortName}
                    </>
                  ) : (
                    'Offseason'
                  )}
                </span>
              </span>
              <Status data={data} now={now} hydrated={hydrated} />
            </Link>
          </li>
        );
      })}
    </TeaserFrame>
  );
}
