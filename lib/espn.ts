// ESPN (unofficial, free) → TeamData. Server-side only.
import { summarizeGames, windowRows, ordinal } from './teamTypes';
import type { Game, TeamData, MiniTable } from './teamTypes';

const ESPN_SITE = 'https://site.api.espn.com/apis/site/v2/sports';
const ESPN_WEB = 'https://site.web.api.espn.com/apis/v2/sports';

export interface EspnTeamConfig {
  sport: string;
  league: string;
  abbr: string;
  standingsQuery: string; // which grouping to rank within (division or conference)
  groupLabel?: string; // overrides ESPN's group name, e.g. "West"
  tableStats: { label: string; stat: string }[];
}

export const ESPN_TEAMS: Record<string, EspnTeamConfig> = {
  lakers: {
    sport: 'basketball',
    league: 'nba',
    abbr: 'LAL',
    standingsQuery: 'type=0&level=0', // conferences
    groupLabel: 'West',
    tableStats: [
      { label: 'W', stat: 'wins' },
      { label: 'L', stat: 'losses' },
      { label: 'GB', stat: 'gamesBehind' },
    ],
  },
  ravens: {
    sport: 'football',
    league: 'nfl',
    abbr: 'BAL',
    standingsQuery: 'level=3', // divisions
    tableStats: [
      { label: 'W', stat: 'wins' },
      { label: 'L', stat: 'losses' },
      { label: 'T', stat: 'ties' },
      { label: 'PCT', stat: 'winPercent' },
    ],
  },
  orioles: {
    sport: 'baseball',
    league: 'mlb',
    abbr: 'BAL',
    standingsQuery: 'level=3', // divisions
    tableStats: [
      { label: 'W', stat: 'wins' },
      { label: 'L', stat: 'losses' },
      { label: 'GB', stat: 'gamesBehind' },
    ],
  },
};

// The schedule endpoint returns score as { value, displayValue }; the scoreboard returns a string.
function parseScore(score: any): number | null {
  if (score == null) return null;
  const n = Number(typeof score === 'object' ? score.value ?? score.displayValue : score);
  return Number.isFinite(n) ? n : null;
}

function statValue(entry: any, name: string): string | null {
  const s = (entry?.stats ?? []).find((x: any) => x?.name === name);
  return s?.displayValue ?? (s?.value != null ? String(s.value) : null);
}

function statNumber(entry: any, name: string): number | null {
  const s = (entry?.stats ?? []).find((x: any) => x?.name === name);
  const n = Number(s?.value ?? s?.displayValue);
  return Number.isFinite(n) ? n : null;
}

// Schedule/standings give a `logos` array (default + dark variants); scoreboard gives a single `logo`.
function teamLogos(team: any): { logo?: string; logoDark?: string } {
  const logos: any[] = team?.logos ?? [];
  const isDark = (l: any) => (l?.rel ?? []).includes('dark');
  const logo = logos.find((l) => !isDark(l))?.href ?? team?.logo ?? undefined;
  const logoDark = logos.find(isDark)?.href ?? undefined;
  return { logo, logoDark };
}

function toGame(ev: any, abbr: string): Game | null {
  const comp = ev?.competitions?.[0];
  const competitors: any[] = comp?.competitors ?? [];
  const us = competitors.find((c) => c?.team?.abbreviation === abbr);
  const them = competitors.find((c) => c?.team?.abbreviation !== abbr);
  if (!us || !them) return null;

  const status = comp?.status?.type ?? {};
  // Postponed/cancelled games come back as state "post" with a 0-0 score but completed: false.
  if (status.state === 'post' && status.completed === false) return null;
  const state: Game['state'] = status.state === 'in' || status.state === 'post' ? status.state : 'pre';
  const teamScore = state === 'pre' ? null : parseScore(us.score);
  const opponentScore = state === 'pre' ? null : parseScore(them.score);

  let result: Game['result'];
  if (state === 'post' && teamScore != null && opponentScore != null) {
    result = teamScore > opponentScore ? 'W' : teamScore < opponentScore ? 'L' : 'T';
  }
  if (state === 'post' && !result) return null; // finished but no usable score

  return {
    id: String(ev?.id),
    date: ev?.date ?? comp?.date,
    timeTbd: comp?.timeValid === false,
    state,
    detail: status.shortDetail ?? status.detail ?? '',
    isHome: us.homeAway === 'home',
    opponent: {
      name: them.team?.displayName ?? 'TBD',
      shortName: them.team?.shortDisplayName ?? them.team?.displayName ?? 'TBD',
      ...teamLogos(them.team),
    },
    teamScore,
    opponentScore,
    result,
  };
}

// Not cached per-request: MLB schedules are 2-4 MB, over Next's 2 MB data-cache limit.
// The route caches the (small) final TeamData instead.
async function getJson(url: string) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`ESPN ${res.status} for ${url.replace(/^https:\/\/[^/]+/, '')}`);
  return res.json();
}

// ESPN dates scoreboards by US Eastern calendar day.
function easternDate(d: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d).replace(/-/g, '');
}

async function loadGames(cfg: EspnTeamConfig): Promise<Game[]> {
  const scheduleUrl = `${ESPN_SITE}/${cfg.sport}/${cfg.league}/teams/${cfg.abbr.toLowerCase()}/schedule`;
  const schedule = await getJson(scheduleUrl);
  let events: any[] = schedule?.events ?? [];

  // Offseason: the default schedule jumps to next season before it starts,
  // so pull in last season's games to keep "last result" and form populated.
  const hasCompleted = (evs: any[]) =>
    evs.some((e) => e?.competitions?.[0]?.status?.type?.completed === true);

  if (!hasCompleted(events)) {
    const year = Number(schedule?.season?.year);
    for (const season of [year, year - 1]) {
      if (!Number.isFinite(season)) break;
      const prev = await getJson(`${scheduleUrl}?season=${season}`).catch(() => null);
      const prevEvents: any[] = prev?.events ?? [];
      if (hasCompleted(prevEvents)) {
        events = [...prevEvents, ...events];
        break;
      }
    }
  }

  // The team schedule can lag during games; if one is starting/underway,
  // swap in the live version from that day's scoreboard.
  const now = Date.now();
  const nearby = events.find((e) => {
    const start = Date.parse(e?.date);
    const state = e?.competitions?.[0]?.status?.type?.state;
    return state !== 'post' && start <= now + 10 * 60_000 && start >= now - 6 * 3600_000;
  });

  if (nearby) {
    const board = await getJson(
      `${ESPN_SITE}/${cfg.sport}/${cfg.league}/scoreboard?dates=${easternDate(new Date(nearby.date))}`
    ).catch(() => null);
    const fresh = board?.events?.find((e: any) => String(e?.id) === String(nearby.id));
    if (fresh) events = events.map((e) => (e === nearby ? fresh : e));
  }

  // De-dupe by id (season merges can overlap) and normalize.
  const seen = new Set<string>();
  const games: Game[] = [];
  for (const ev of events) {
    if (seen.has(String(ev?.id))) continue;
    seen.add(String(ev?.id));
    const g = toGame(ev, cfg.abbr);
    if (g) games.push(g);
  }
  return games;
}

function findGroup(node: any, abbr: string): any | null {
  if (!node) return null;
  if (node?.standings?.entries?.some((e: any) => e?.team?.abbreviation === abbr)) return node;
  for (const k of node?.children ?? []) {
    const r = findGroup(k, abbr);
    if (r) return r;
  }
  return null;
}

// ESPN has no divisionRank stat, so order the group by win %,
// breaking ties with playoffSeed (which reflects the league's real tiebreakers).
function sortGroup(entries: any[]): any[] {
  return [...entries].sort((a, b) => {
    const pct = (statNumber(b, 'winPercent') ?? 0) - (statNumber(a, 'winPercent') ?? 0);
    if (pct !== 0) return pct;
    return (statNumber(a, 'playoffSeed') ?? 99) - (statNumber(b, 'playoffSeed') ?? 99);
  });
}

export async function getEspnTeam(cfg: EspnTeamConfig): Promise<TeamData> {
  const [standings, games] = await Promise.all([
    getJson(`${ESPN_WEB}/${cfg.sport}/${cfg.league}/standings?${cfg.standingsQuery}`),
    loadGames(cfg),
  ]);

  const group = findGroup(standings, cfg.abbr);
  const sorted = group ? sortGroup(group.standings.entries) : [];
  const rankIdx = sorted.findIndex((e) => e?.team?.abbreviation === cfg.abbr);
  const entry = sorted[rankIdx] ?? null;
  const groupName = cfg.groupLabel ?? group?.shortName ?? group?.name ?? '';

  const wins = statNumber(entry, 'wins');
  const losses = statNumber(entry, 'losses');
  const ties = statNumber(entry, 'ties');

  const record =
    wins != null && losses != null ? `${wins}-${losses}${ties ? `-${ties}` : ''}` : 'N/A';
  const winRate =
    wins != null && losses != null && wins + losses > 0
      ? Math.round((wins / (wins + losses)) * 100)
      : undefined;

  let table: MiniTable | null = null;
  if (sorted.length) {
    const rows = sorted.map((e, i) => ({
      rank: i + 1,
      name: e?.team?.shortDisplayName ?? e?.team?.displayName ?? '',
      ...teamLogos(e?.team),
      isTeam: e?.team?.abbreviation === cfg.abbr,
      values: cfg.tableStats.map((s) => statValue(e, s.stat) ?? '-'),
    }));
    table = {
      title: group?.name ?? groupName,
      columns: cfg.tableStats.map((s) => s.label),
      rows: windowRows(rows),
    };
  }

  return {
    record,
    standing: rankIdx >= 0 && groupName ? `${ordinal(rankIdx + 1)} in ${groupName}` : 'N/A',
    winRate,
    streak: statValue(entry, 'streak') ?? undefined,
    table,
    ...summarizeGames(games),
  };
}
