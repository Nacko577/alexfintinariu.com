import { Suspense } from 'react';
import TeamsPageShell from '@/components/Teams/TeamsPageShell';
import TeamsBoard, { TeamsBoardSkeleton, TeamError } from '@/components/Teams/TeamsBoard';
import { getTeamData } from '@/lib/teamData';
import { teamsConfig } from '@/lib/teamsConfig';
import { EMPTY_TEAM_DATA, TeamData } from '@/lib/teamTypes';

// Rendered per request from the 30s team-data cache (lib/teamData), so the page arrives
// with every card filled in instead of fetching four APIs in the browser after load.
export const dynamic = 'force-dynamic';

async function TeamsBoardServer() {
  const results = await Promise.allSettled(teamsConfig.map((t) => getTeamData(t.route)));
  const teams: Record<string, TeamData> = {};
  const errors: Record<string, TeamError> = {};

  results.forEach((r, i) => {
    const { id } = teamsConfig[i];
    if (r.status === 'fulfilled') {
      teams[id] = r.value.data;
      errors[id] = { hasError: false };
    } else {
      teams[id] = EMPTY_TEAM_DATA;
      errors[id] = { hasError: true, message: (r.reason as Error)?.message || 'Failed to load data' };
    }
  });

  return <TeamsBoard initialTeams={teams} initialErrors={errors} />;
}

export default function TeamsPage() {
  return (
    <TeamsPageShell>
      <Suspense fallback={<TeamsBoardSkeleton />}>
        <TeamsBoardServer />
      </Suspense>
    </TeamsPageShell>
  );
}
