import { NextResponse } from 'next/server';
import { ESPN_TEAMS, getEspnTeam } from '@/lib/espn';
import { getManUtd } from '@/lib/footballData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/teams/{lakers|ravens|orioles|manutd}
export async function GET(_req: Request, { params }: { params: { team: string } }) {
  const { team } = params;

  try {
    if (team === 'manutd') {
      const apiKey = process.env.FOOTBALL_API_KEY;
      if (!apiKey) {
        console.error('FOOTBALL_API_KEY not configured in environment variables');
        return NextResponse.json({ error: 'FOOTBALL_API_KEY not configured' }, { status: 500 });
      }
      return NextResponse.json(await getManUtd(apiKey), { headers: { 'Cache-Control': 'no-store' } });
    }

    const cfg = ESPN_TEAMS[team];
    if (!cfg) {
      return NextResponse.json({ error: `Unknown team "${team}"` }, { status: 404 });
    }
    return NextResponse.json(await getEspnTeam(cfg), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e: any) {
    console.error(`Error fetching ${team} data:`, e);
    return NextResponse.json({ error: e?.message ?? `Failed to fetch ${team} data` }, { status: 502 });
  }
}
