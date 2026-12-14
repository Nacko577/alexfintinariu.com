// Server-side entry point for team data, shared by /api/teams/[team] and server-rendered pages.
import { unstable_cache } from 'next/cache';
import { ESPN_TEAMS, getEspnTeam } from './espn';
import { getManUtd } from './footballData';
import type { TeamData } from './teamTypes';

// Seconds to reuse a team's result. Short enough for live scores (the page polls every 60s),
// long enough to keep football-data.org under its 10 requests/minute free-tier limit.
export const TEAM_DATA_CACHE_SECONDS = 30;

export class TeamDataError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

// Caches the small normalized result rather than the raw upstream JSON
// (some ESPN schedules are over Next's 2 MB data-cache limit). Errors aren't cached.
const fetchTeamData = unstable_cache(
  async (team: string): Promise<TeamData> => {
    if (team === 'manutd') return getManUtd(process.env.FOOTBALL_API_KEY!);
    return getEspnTeam(ESPN_TEAMS[team]);
  },
  ['team-data-v1'],
  { revalidate: TEAM_DATA_CACHE_SECONDS }
);

// Last successful result per team, served if an upstream call fails (e.g. a 429 rate limit),
// so a hiccup doesn't blank the card. Per server instance, in memory only.
const lastGood = new Map<string, TeamData>();

/** Returns `stale: true` when serving the last good result after an upstream failure. */
export async function getTeamData(team: string): Promise<{ data: TeamData; stale: boolean }> {
  if (team === 'manutd' && !process.env.FOOTBALL_API_KEY) {
    console.error('FOOTBALL_API_KEY not configured in environment variables');
    throw new TeamDataError('FOOTBALL_API_KEY not configured', 500);
  }
  if (team !== 'manutd' && !ESPN_TEAMS[team]) {
    throw new TeamDataError(`Unknown team "${team}"`, 404);
  }

  try {
    const data = await fetchTeamData(team);
    lastGood.set(team, data);
    return { data, stale: false };
  } catch (e: any) {
    const stale = lastGood.get(team);
    if (stale) {
      console.warn(`Serving last good ${team} data after error:`, e?.message);
      return { data: stale, stale: true };
    }
    console.error(`Error fetching ${team} data:`, e);
    throw new TeamDataError(e?.message ?? `Failed to fetch ${team} data`, 502);
  }
}
