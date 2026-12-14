'use client';

import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import type { Game, GameResult, MiniTable, TeamData } from '@/lib/teamTypes';

interface TeamCardProps {
  teamId: string;
  name: string;
  league: string;
  leagueSub?: string;
  icon: string;
  data: TeamData;
  loading?: boolean;
  error?: {
    hasError: boolean;
    message?: string;
  };
  onRetry?: () => void;
  onRefresh?: () => void;
}

type TabId = 'overview' | 'results' | 'schedule' | 'table';

const RESULT_LABELS: Record<GameResult, string> = { W: 'Win', L: 'Loss', D: 'Draw', T: 'Tie' };

function streakTone(streak: string) {
  if (streak.startsWith('W')) return 'positive';
  if (streak.startsWith('L')) return 'negative';
  return 'neutral';
}

// Re-renders every `ms` so countdowns stay current.
function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function isGameToday(game: Game | null, now = Date.now()) {
  return !!game && new Date(game.date).toDateString() === new Date(now).toDateString();
}

function formatTime(game: Game) {
  return game.timeTbd ? 'TBD' : new Date(game.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatGameDate(game: Game, withTime = true) {
  const date = new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (!withTime) return date;
  return `${date} · ${game.timeTbd ? 'Time TBD' : formatTime(game)}`;
}

function formatCountdown(game: Game, now: number) {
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
function TeamLogo({ src, srcDark }: { src?: string; srcDark?: string }) {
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

function Matchup({ game, full = false }: { game: Game; full?: boolean }) {
  return (
    <span className="matchup">
      <span className="matchup-prefix">{game.isHome ? 'vs' : '@'}</span>
      <TeamLogo src={game.opponent.logo} srcDark={game.opponent.logoDark} />
      <span className="matchup-name">{full ? game.opponent.name : game.opponent.shortName}</span>
    </span>
  );
}

function ResultChip({ result }: { result: GameResult }) {
  return (
    <span className={`result-chip form-${result}`} title={RESULT_LABELS[result]}>
      {result}
    </span>
  );
}

function Score({ game }: { game: Game }) {
  if (game.teamScore == null || game.opponentScore == null) return null;
  return (
    <span className="game-score">
      {game.teamScore}–{game.opponentScore}
    </span>
  );
}

function TrophyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <line x1="16" x2="16" y1="2" y2="6" />
      <line x1="8" x2="8" y1="2" y2="6" />
      <line x1="3" x2="21" y1="10" y2="10" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
      <path d="M16 18h.01" />
    </svg>
  );
}

function StandingsTable({ table }: { table: MiniTable }) {
  return (
    <div className="mini-table-wrap">
      <table className="mini-table">
        <caption>{table.title}</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col" className="mini-table-team">Team</th>
            {table.columns.map((c) => (
              <th scope="col" key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={`${r.rank}-${r.name}`} className={r.isTeam ? 'is-team' : undefined}>
              <td>{r.rank}</td>
              <td className="mini-table-team">
                <TeamLogo src={r.logo} srcDark={r.logoDark} />
                <span>{r.name}</span>
              </td>
              {r.values.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GameList({ games, kind }: { games: Game[]; kind: 'results' | 'schedule' }) {
  return (
    <ul className="game-list">
      {games.map((g) => (
        <li key={g.id} className="game-row">
          <span className="game-row-date">{formatGameDate(g, false)}</span>
          <Matchup game={g} />
          {kind === 'results' ? (
            <span className="game-row-end">
              {g.result && <ResultChip result={g.result} />}
              <Score game={g} />
            </span>
          ) : (
            <span className="game-row-end game-row-time">{formatTime(g)}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function TeamCard({ teamId, name, league, leagueSub, icon, data, loading, error, onRetry, onRefresh }: TeamCardProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<TabId>('overview');
  const tabsId = useId();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const now = useNow();
  const hasError = error?.hasError && !loading;
  const busy = loading || refreshing;

  const handleRefresh = async () => {
    if (onRefresh) {
      setRefreshing(true);
      await onRefresh();
      setRefreshing(false);
    }
  };

  // Determine if this team uses points (soccer) or streak (US sports)
  const showPoints = teamId === 'manchester-united';
  const { lastGame, liveGame, nextGame } = data;
  const gameDay = !liveGame && isGameToday(nextGame, now);

  // Only offer tabs that have something to show.
  const tabs: { id: TabId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    ...(data.recentGames.length ? [{ id: 'results' as const, label: 'Results' }] : []),
    ...(data.upcomingGames.length ? [{ id: 'schedule' as const, label: 'Schedule' }] : []),
    ...(data.table ? [{ id: 'table' as const, label: 'Table' }] : []),
  ];
  const activeTab: TabId = busy || !tabs.some((t) => t.id === tab) ? 'overview' : tab;

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = tabs.findIndex((t) => t.id === activeTab);
    const next =
      e.key === 'ArrowRight' ? tabs[(i + 1) % tabs.length]
      : e.key === 'ArrowLeft' ? tabs[(i - 1 + tabs.length) % tabs.length]
      : e.key === 'Home' ? tabs[0]
      : e.key === 'End' ? tabs[tabs.length - 1]
      : null;
    if (!next) return;
    e.preventDefault();
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const statValue = (value: string | undefined, className = '') =>
    loading ? (
      <div className="skeleton skeleton-stat"></div>
    ) : refreshing ? (
      <span className="stat-value updating">Updating...</span>
    ) : (
      <span className={`stat-value ${className}`}>{value || 'N/A'}</span>
    );

  return (
    <div className={`team-card ${loading ? 'loading' : ''} ${hasError ? 'has-error' : ''} ${refreshing ? 'refreshing' : ''}`} data-team={teamId}>
      {/* Team-colored top border */}
      <div className="team-color-bar" />

      {/* Header: Logo + Info + Refresh */}
      <div className="team-header">
        <div className="team-logo">
          {loading ? (
            <div className="skeleton skeleton-logo"></div>
          ) : (
            <Image
              src={icon}
              alt={`${name} logo`}
              width={104}
              height={104}
              quality={100}
              unoptimized
              className="team-icon-img"
            />
          )}
        </div>
        <div className="team-info">
          {loading ? (
            <>
              <div className="skeleton skeleton-title"></div>
              <div className="skeleton skeleton-subtitle"></div>
            </>
          ) : (
            <>
              <h2 className="team-name">{name}</h2>
              <p className="team-league">
                {league}
                {leagueSub && (
                  <>
                    <span className="league-separator">|</span>
                    {leagueSub}
                  </>
                )}
                {liveGame && <span className="status-pill live">Live</span>}
                {gameDay && <span className="status-pill game-day">Game day</span>}
                {!liveGame && !gameDay && data.offseason && <span className="status-pill">Offseason</span>}
              </p>
            </>
          )}
        </div>
        {!loading && onRefresh && (
          <button
            className="team-refresh-button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label={`Refresh ${name} data`}
            title="Refresh team data"
          >
            <span className={`team-refresh-icon ${refreshing ? 'spinning' : ''}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 4v6h-6" />
                <path d="M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
                <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
              </svg>
            </span>
          </button>
        )}
      </div>

      {/* Stats Row */}
      <div className="team-stats">
        <div className="stat-item">
          <span className="stat-label">Record</span>
          {statValue(data.record)}
        </div>
        <div className="stat-item">
          <span className="stat-label">Standing</span>
          {statValue(data.standing)}
        </div>

        {/* Points for soccer, Streak for US sports */}
        {showPoints ? (
          <div className="stat-item">
            <span className="stat-label">Points</span>
            {statValue(data.points)}
          </div>
        ) : (
          <div className="stat-item">
            <span className="stat-label">Streak</span>
            {statValue(data.streak, data.streak ? `tone-${streakTone(data.streak)}` : '')}
          </div>
        )}
      </div>

      {/* Win Rate Bar */}
      <div className="win-rate-section">
        <div className="win-rate-header">
          <span className="win-rate-label">WIN RATE</span>
          {loading ? (
            <div className="skeleton skeleton-winrate-pct"></div>
          ) : refreshing ? (
            <span className="win-rate-pct updating">...</span>
          ) : (
            <span className="win-rate-pct">{data.winRate != null ? `${data.winRate}%` : 'N/A'}</span>
          )}
        </div>
        <div className="win-rate-track">
          {busy ? (
            <div className="skeleton skeleton-winrate-bar"></div>
          ) : (
            <div
              className="win-rate-fill"
              style={{ width: `${data.winRate ?? 0}%` }}
            />
          )}
        </div>
      </div>

      {/* Recent form */}
      <div className="form-section">
        <span className="win-rate-label">LAST 5</span>
        {busy ? (
          <div className="skeleton skeleton-form"></div>
        ) : data.form.length > 0 ? (
          <ol className="form-dots" aria-label="Last five results, oldest to newest">
            {data.form.map((r, i) => (
              <li key={i} className={`form-dot form-${r}`} title={RESULT_LABELS[r]}>
                {r}
              </li>
            ))}
          </ol>
        ) : (
          <span className="form-empty">No games yet</span>
        )}
      </div>

      {/* Tabs */}
      {!busy && tabs.length > 1 && (
        <div className="team-tabs" role="tablist" aria-label={`${name} details`}>
          {tabs.map((t) => (
            <button
              key={t.id}
              ref={(el) => { tabRefs.current[t.id] = el; }}
              id={`${tabsId}-tab-${t.id}`}
              role="tab"
              aria-selected={activeTab === t.id}
              aria-controls={`${tabsId}-panel`}
              tabIndex={activeTab === t.id ? 0 : -1}
              className={`team-tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
              onKeyDown={onTabKeyDown}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div
        className="team-panel"
        id={`${tabsId}-panel`}
        role={!busy && tabs.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={!busy && tabs.length > 1 ? `${tabsId}-tab-${activeTab}` : undefined}
      >
        {activeTab === 'overview' && (
          <div className="team-results">
            {!busy && liveGame && (
              <div className="result-item live">
                <div className="result-icon live-icon"><span className="live-dot" /></div>
                <div className="result-content">
                  <span className="result-label">LIVE · {liveGame.detail}</span>
                  <span className="result-value game-line">
                    <Matchup game={liveGame} full />
                    <Score game={liveGame} />
                  </span>
                </div>
              </div>
            )}

            <div className="result-item">
              <div className="result-icon"><TrophyIcon /></div>
              <div className="result-content">
                <span className="result-label">LAST RESULT</span>
                {loading ? (
                  <div className="skeleton skeleton-result"></div>
                ) : refreshing ? (
                  <span className="result-value updating">Updating...</span>
                ) : lastGame ? (
                  <>
                    <span className="result-value game-line">
                      <Matchup game={lastGame} full />
                      <span className="game-line-end">
                        {lastGame.result && <ResultChip result={lastGame.result} />}
                        <Score game={lastGame} />
                      </span>
                    </span>
                    <span className="result-sub">{formatGameDate(lastGame, false)}</span>
                  </>
                ) : (
                  <span className="result-value">{hasError ? 'Unable to load' : 'No recent result'}</span>
                )}
              </div>
            </div>

            <div className="result-item">
              <div className="result-icon"><CalendarIcon /></div>
              <div className="result-content">
                <span className="result-label">{data.offseason && nextGame ? 'SEASON OPENER' : 'NEXT GAME'}</span>
                {loading ? (
                  <div className="skeleton skeleton-result"></div>
                ) : refreshing ? (
                  <span className="result-value updating">Updating...</span>
                ) : nextGame ? (
                  <>
                    <span className="result-value game-line">
                      <Matchup game={nextGame} full />
                      <span className="countdown-pill">{formatCountdown(nextGame, now)}</span>
                    </span>
                    <span className="result-sub">{formatGameDate(nextGame)}</span>
                  </>
                ) : (
                  <span className="result-value">{hasError ? 'Unable to load' : 'No upcoming game'}</span>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'results' && <GameList games={data.recentGames} kind="results" />}
        {activeTab === 'schedule' && <GameList games={data.upcomingGames} kind="schedule" />}
        {activeTab === 'table' && data.table && <StandingsTable table={data.table} />}
      </div>

      {/* Error State */}
      {hasError && (
        <div className="team-error">
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span className="error-text">{error?.message || 'Failed to load data'}</span>
          </div>
          {onRetry && (
            <button className="retry-button" onClick={onRetry} aria-label={`Retry loading ${name}`}>
              <span className="retry-icon">↻</span>
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
