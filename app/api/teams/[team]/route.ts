import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { ESPN_TEAMS, getEspnTeam } from '@/lib/espn';
import { getManUtd } from '@/lib/footballData';
import type { TeamData } from '@/lib/teamTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Seconds to reuse a team's result. Short enough for live scores (the page polls every 60s),
// long enough to keep football-data.org under its 10 requests/minute free-tier limit.
const CACHE_SECONDS = 30;

// Caches the small normalized result rather than the raw upstream JSON
// (some ESPN schedules are over Next's 2 MB data-cache limit). Errors aren't cached.
const getTeamData = unstable_cache(
  async (team: string): Promise<TeamData> => {
    if (team === 'manutd') return getManUtd(process.env.FOOTBALL_API_KEY!);
    return getEspnTeam(ESPN_TEAMS[team]);
  },
  ['team-data-v1'],
  { revalidate: CACHE_SECONDS }
);

// Last successful result per team, served if an upstream call fails (e.g. a 429 rate limit),
// so a hiccup doesn't blank the card. Per server instance, in memory only.
const lastGood = new Map<string, TeamData>();

// GET /api/teams/{lakers|ravens|orioles|manutd}
export async function GET(_req: Request, { params }: { params: { team: string } }) {
  const { team } = params;

  if (team === 'manutd' && !process.env.FOOTBALL_API_KEY) {
    console.error('FOOTBALL_API_KEY not configured in environment variables');
    return NextResponse.json({ error: 'FOOTBALL_API_KEY not configured' }, { status: 500 });
  }
  if (team !== 'manutd' && !ESPN_TEAMS[team]) {
    return NextResponse.json({ error: `Unknown team "${team}"` }, { status: 404 });
  }

  try {
    const data = await getTeamData(team);
    lastGood.set(team, data);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e: any) {
    const stale = lastGood.get(team);
    if (stale) {
      console.warn(`Serving last good ${team} data after error:`, e?.message);
      return NextResponse.json(stale, { headers: { 'Cache-Control': 'no-store', 'X-Data-Stale': '1' } });
    }
    console.error(`Error fetching ${team} data:`, e);
    return NextResponse.json({ error: e?.message ?? `Failed to fetch ${team} data` }, { status: 502 });
  }
}
