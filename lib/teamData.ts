// Server-side entry point for team data, shared by /api/teams/[team] and server-rendered pages.
import { ESPN_TEAMS, getEspnTeam } from './espn';
import { getManUtd } from './footballData';
import type { TeamData } from './teamTypes';

// How long a team's result is reused before fetching again. Short enough for live scores
// (pages poll every 60s), long enough to keep football-data.org under its 10 requests/minute limit.
export const TEAM_DATA_CACHE_SECONDS = 30;

// If an upstream call fails, serve the last good result only if it's at most this old;
// older than that it could be badly out of date (e.g. a game shown live hours after it ended).
const STALE_FALLBACK_MS = 15 * 60_000;

export class TeamDataError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/*
 * A plain in-memory cache, per server instance. Deliberately NOT Next's unstable_cache: that one
 * serves the old copy and refreshes in the background, and on serverless hosts the background
 * refresh can be cut off, leaving a stale copy (say, mid-game "live" data) served indefinitely.
 * Here an expired entry is re-fetched within the request, so data is never older than the TTL.
 */
const cache = new Map<string, { data: TeamData; at: number }>();
const inFlight = new Map<string, Promise<TeamData>>(); // concurrent requests share one upstream fetch

function fetchUncached(team: string): Promise<TeamData> {
  if (team === 'manutd') return getManUtd(process.env.FOOTBALL_API_KEY!);
  return getEspnTeam(ESPN_TEAMS[team]);
}

/** Returns `stale: true` when serving a recent good result after an upstream failure. */
export async function getTeamData(team: string): Promise<{ data: TeamData; stale: boolean }> {
  if (team === 'manutd' && !process.env.FOOTBALL_API_KEY) {
    console.error('FOOTBALL_API_KEY not configured in environment variables');
    throw new TeamDataError('FOOTBALL_API_KEY not configured', 500);
  }
  if (team !== 'manutd' && !ESPN_TEAMS[team]) {
    throw new TeamDataError(`Unknown team "${team}"`, 404);
  }

  const hit = cache.get(team);
  if (hit && Date.now() - hit.at < TEAM_DATA_CACHE_SECONDS * 1000) {
    return { data: hit.data, stale: false };
  }

  let pending = inFlight.get(team);
  if (!pending) {
    pending = fetchUncached(team).finally(() => inFlight.delete(team));
    inFlight.set(team, pending);
  }

  try {
    const data = await pending;
    cache.set(team, { data, at: Date.now() });
    return { data, stale: false };
  } catch (e: any) {
    if (hit && Date.now() - hit.at < STALE_FALLBACK_MS) {
      console.warn(`Serving ${team} data from ${Math.round((Date.now() - hit.at) / 1000)}s ago after error:`, e?.message);
      return { data: hit.data, stale: true };
    }
    console.error(`Error fetching ${team} data:`, e);
    throw new TeamDataError(e?.message ?? `Failed to fetch ${team} data`, 502);
  }
}
