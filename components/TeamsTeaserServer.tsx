// Loads the teaser's data on the server (from the same 30s cache as /api/teams),
// so the home page arrives with the teaser already filled in.
import { getTeamData } from '@/lib/teamData';
import { teamsConfig } from '@/lib/teamsConfig';
import TeamsTeaser, { TeaserRow } from './TeamsTeaser';

export default async function TeamsTeaserServer() {
  const results = await Promise.allSettled(teamsConfig.map((t) => getTeamData(t.route)));
  const rows: TeaserRow[] = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') rows.push({ team: teamsConfig[i], data: r.value.data });
  });
  return <TeamsTeaser initialRows={rows} />;
}
