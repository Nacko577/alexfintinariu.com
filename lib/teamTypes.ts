// Shape shared by the /api/teams/[team] route and the teams page.

export type GameResult = 'W' | 'L' | 'D' | 'T';

export interface Opponent {
  name: string;
  shortName: string;
  logo?: string;
  logoDark?: string; // variant for dark backgrounds, when the source has one
}

export interface Game {
  id: string;
  date: string; // ISO start time
  timeTbd: boolean; // date known, kick-off time not yet set
  state: 'pre' | 'in' | 'post';
  detail: string; // e.g. "Final", "Q3 4:12", "Top 5th", "HT"
  isHome: boolean;
  opponent: Opponent;
  teamScore: number | null;
  opponentScore: number | null;
  result?: GameResult; // only when state === 'post'
}

export interface TableRow {
  rank: number;
  name: string;
  logo?: string;
  logoDark?: string;
  isTeam: boolean;
  values: string[]; // one per MiniTable column
}

export interface MiniTable {
  title: string;
  columns: string[];
  rows: TableRow[];
}

export interface TeamData {
  record: string;
  standing: string;
  points?: string; // soccer only
  winRate?: number; // 0-100
  streak?: string; // e.g. "W3", "L8" (US sports)
  form: GameResult[]; // last 5, oldest first
  lastGame: Game | null;
  liveGame: Game | null;
  nextGame: Game | null;
  recentGames: Game[]; // newest first
  upcomingGames: Game[]; // soonest first
  table: MiniTable | null;
  offseason: boolean;
}

export const EMPTY_TEAM_DATA: TeamData = {
  record: 'N/A',
  standing: 'N/A',
  form: [],
  lastGame: null,
  liveGame: null,
  nextGame: null,
  recentGames: [],
  upcomingGames: [],
  table: null,
  offseason: false,
};

const MAX_LIVE_MS = 6 * 3600_000;

// Shared post-processing: split games into past / live / upcoming.
export function summarizeGames(games: Game[], now = Date.now()) {
  const past = games
    .filter((g) => g.state === 'post')
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  // Sanity check: no game in these leagues runs 6 hours, so an "in progress" game that started
  // longer ago than that is stale data (it ended); never show it as live.
  const liveGame =
    games.find((g) => g.state === 'in' && now - Date.parse(g.date) < MAX_LIVE_MS) ?? null;
  const upcoming = games
    .filter((g) => g.state === 'pre' && Date.parse(g.date) > now - 6 * 3600_000)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  const lastGame = past[0] ?? null;
  const nextGame = upcoming[0] ?? null;

  // "Offseason" = nothing played in the last 3 weeks and nothing in the next 3.
  const THREE_WEEKS = 21 * 24 * 3600_000;
  const offseason =
    !liveGame &&
    (!lastGame || now - Date.parse(lastGame.date) > THREE_WEEKS) &&
    (!nextGame || Date.parse(nextGame.date) - now > THREE_WEEKS);

  return {
    lastGame,
    liveGame,
    nextGame,
    recentGames: past.slice(0, 5),
    upcomingGames: upcoming.slice(0, 5),
    form: past.slice(0, 5).map((g) => g.result!).reverse(),
    offseason,
  };
}

// Shows the whole table if it's short, otherwise a 5-row window around the team.
export function windowRows<T extends { isTeam: boolean }>(rows: T[], size = 5): T[] {
  if (rows.length <= size + 2) return rows;
  const idx = Math.max(0, rows.findIndex((r) => r.isTeam));
  const start = Math.min(Math.max(0, idx - Math.floor(size / 2)), rows.length - size);
  return rows.slice(start, start + size);
}

export function ordinal(num: number): string {
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) return `${num}st`;
  if (j === 2 && k !== 12) return `${num}nd`;
  if (j === 3 && k !== 13) return `${num}rd`;
  return `${num}th`;
}
