import { NextResponse } from 'next/server';
import { getTeamData, TeamDataError } from '@/lib/teamData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/teams/{lakers|ravens|orioles|manutd}
export async function GET(_req: Request, { params }: { params: { team: string } }) {
  try {
    const { data, stale } = await getTeamData(params.team);
    const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
    if (stale) headers['X-Data-Stale'] = '1';
    return NextResponse.json(data, { headers });
  } catch (e: any) {
    const status = e instanceof TeamDataError ? e.status : 502;
    return NextResponse.json({ error: e?.message ?? 'Failed to fetch team data' }, { status });
  }
}
