// football-data.org → TeamData for Manchester United. Server-side only.
import { summarizeGames, windowRows, ordinal } from './teamTypes';
import type { Game, TeamData, MiniTable } from './teamTypes';

const BASE = 'https://api.football-data.org/v4';
const MAN_UTD_ID = 66;

// football-data.org identifies a season by its start year (2026 = 2026-27).
// The PL season starts in August, so roll over on Jul 1.
function currentSeason(d = new Date()) {
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
}

function toGame(m: any): Game | null {
  const isHome = m.homeTeam?.id === MAN_UTD_ID;
  const them = isHome ? m.awayTeam : m.homeTeam;

  let state: Game['state'];
  let detail = '';
  switch (m.status) {
    case 'FINISHED':
      state = 'post';
      detail = 'FT';
      break;
    case 'IN_PLAY':
      state = 'in';
      detail = m.minute ? `${m.minute}'` : 'Live';
      break;
    case 'PAUSED':
      state = 'in';
      detail = 'HT';
      break;
    case 'SCHEDULED':
    case 'TIMED':
      state = 'pre';
      break;
    default:
      return null; // POSTPONED, CANCELLED, SUSPENDED…
  }

  const ft = m.score?.fullTime ?? {};
  const teamScore = state === 'pre' ? null : (isHome ? ft.home : ft.away) ?? null;
  const opponentScore = state === 'pre' ? null : (isHome ? ft.away : ft.home) ?? null;

  let result: Game['result'];
  if (state === 'post' && teamScore != null && opponentScore != null) {
    result = teamScore > opponentScore ? 'W' : teamScore < opponentScore ? 'L' : 'D';
  }

  return {
    id: String(m.id),
    date: m.utcDate,
    // SCHEDULED = date set, kick-off time not confirmed yet (TIMED = confirmed)
    timeTbd: m.status === 'SCHEDULED',
    state,
    detail,
    isHome,
    opponent: {
      name: them?.name ?? 'TBD',
      shortName: them?.shortName ?? them?.name ?? 'TBD',
      logo: them?.crest ?? undefined,
    },
    teamScore,
    opponentScore,
    result,
  };
}

export async function getManUtd(apiKey: string): Promise<TeamData> {
  const season = currentSeason();
  const headers = { 'X-Auth-Token': apiKey };

  const [matchesRes, standingsRes] = await Promise.all([
    // The route caches the final result for 30s, which keeps us under the free tier's 10 requests/minute.
    fetch(`${BASE}/teams/${MAN_UTD_ID}/matches?competitions=PL&season=${season}&limit=38`, { headers, cache: 'no-store' }),
    fetch(`${BASE}/competitions/PL/standings?season=${season}`, { headers, cache: 'no-store' }),
  ]);

  if (matchesRes.status === 429) {
    throw new Error('football-data.org rate limit reached. Try again in a minute.');
  }
  if (!matchesRes.ok) {
    throw new Error(`Matches API error: ${matchesRes.status} - ${await matchesRes.text()}`);
  }
  const matches: any[] = (await matchesRes.json())?.matches ?? [];

  let standings: any = null;
  if (standingsRes.ok) {
    standings = await standingsRes.json();
  } else {
    console.warn('Standings API error (non-fatal):', standingsRes.status, await standingsRes.text());
  }

  const games = matches.map(toGame).filter((g): g is Game => g !== null);

  const tableData: any[] =
    standings?.standings?.find((s: any) => s.type === 'TOTAL')?.table ?? standings?.standings?.[0]?.table ?? [];
  const row = tableData.find((t: any) => t.team?.id === MAN_UTD_ID);

  let table: MiniTable | null = null;
  if (tableData.length) {
    table = {
      title: 'Premier League',
      columns: ['P', 'GD', 'PTS'],
      rows: windowRows(
        tableData.map((t: any) => ({
          rank: t.position,
          name: t.team?.shortName ?? t.team?.name ?? '',
          logo: t.team?.crest ?? undefined,
          isTeam: t.team?.id === MAN_UTD_ID,
          values: [
            String(t.playedGames),
            t.goalDifference > 0 ? `+${t.goalDifference}` : String(t.goalDifference),
            String(t.points),
          ],
        }))
      ),
    };
  }

  const played = row ? row.won + row.draw + row.lost : 0;

  return {
    record: row ? `${row.won}-${row.draw}-${row.lost}` : 'N/A',
    standing: row ? `${ordinal(row.position)} Place` : 'N/A',
    points: row?.points != null ? String(row.points) : undefined,
    winRate: played > 0 ? Math.round((row.won / played) * 100) : undefined,
    table,
    ...summarizeGames(games),
  };
}
