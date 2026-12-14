'use client';

// The interactive team grid. Starts with data rendered on the server (see app/teams/page.tsx),
// then handles refresh/retry and re-fetches teams with a live game every minute.
import { useEffect, useState } from 'react';
import TeamCard from './TeamCard';
import { startsWithin } from './gameFormat';
import { loadTeam as fetchTeam, TeamData } from '@/lib/teams';
import { EMPTY_TEAM_DATA } from '@/lib/teamTypes';
import { teamsConfig } from '@/lib/teamsConfig';

const LIVE_REFRESH_MS = 60_000;

export interface TeamError {
  hasError: boolean;
  message?: string;
}

interface TeamsBoardProps {
  initialTeams: Record<string, TeamData>;
  initialErrors: Record<string, TeamError>;
}

export default function TeamsBoard({ initialTeams, initialErrors }: TeamsBoardProps) {
  const [teams, setTeams] = useState(initialTeams);
  const [errors, setErrors] = useState(initialErrors);

  const loadTeam = async (team: (typeof teamsConfig)[0]) => {
    try {
      const data = await fetchTeam(team.route);
      setTeams((prev) => ({ ...prev, [team.id]: data }));
      setErrors((prev) => ({ ...prev, [team.id]: { hasError: false } }));
    } catch (error: any) {
      console.error(`Error loading ${team.name}:`, error);
      setErrors((prev) => ({ ...prev, [team.id]: { hasError: true, message: error?.message || 'Failed to load data' } }));
      setTeams((prev) => ({ ...prev, [team.id]: prev[team.id] ?? EMPTY_TEAM_DATA }));
    }
  };

  const retryTeam = async (teamId: string) => {
    const team = teamsConfig.find((t) => t.id === teamId);
    if (!team) return;
    setErrors((prev) => ({ ...prev, [teamId]: { hasError: false } }));
    await loadTeam(team);
  };

  const refreshTeam = async (teamId: string) => {
    const team = teamsConfig.find((t) => t.id === teamId);
    if (!team) return;

    try {
      // Minimum delay so the "Updating..." state is visible
      const [data] = await Promise.all([fetchTeam(team.route), new Promise((resolve) => setTimeout(resolve, 800))]);
      setTeams((prev) => ({ ...prev, [teamId]: data }));
      setErrors((prev) => ({ ...prev, [teamId]: { hasError: false } }));
    } catch (error: any) {
      console.error(`Error refreshing ${team.name}:`, error);
      setErrors((prev) => ({ ...prev, [teamId]: { hasError: true, message: error?.message || 'Failed to refresh data' } }));
    }
  };

  // While any team has a game in progress, quietly re-fetch it every minute.
  const liveTeamIds = teamsConfig.filter((t) => teams[t.id]?.liveGame).map((t) => t.id).join(',');
  useEffect(() => {
    if (!liveTeamIds) return;
    const timer = setInterval(() => {
      for (const id of liveTeamIds.split(',')) {
        const team = teamsConfig.find((t) => t.id === id);
        if (!team) continue;
        fetchTeam(team.route)
          .then((data) => setTeams((prev) => ({ ...prev, [id]: data })))
          .catch((err) => console.warn(`Live refresh failed for ${team.name}:`, err));
      }
    }, LIVE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [liveTeamIds]);

  // Bring teams that are playing to the front: live, then starting within 24h, then the usual order.
  // (Timezone-independent, so the server and the browser agree on the order.)
  const priority = (id: string) => {
    const d = teams[id];
    if (d?.liveGame) return 0;
    if (startsWithin(d?.nextGame ?? null, 24)) return 1;
    return 2;
  };
  const orderedTeams = [...teamsConfig].sort((a, b) => priority(a.id) - priority(b.id));

  return (
    <div className="teams-grid">
      {orderedTeams.map((team) => (
        <TeamCard
          key={team.id}
          teamId={team.id}
          name={team.name}
          league={team.league}
          leagueSub={team.leagueSub}
          icon={team.icon}
          data={teams[team.id] ?? EMPTY_TEAM_DATA}
          error={errors[team.id]}
          onRetry={() => retryTeam(team.id)}
          onRefresh={() => refreshTeam(team.id)}
        />
      ))}
    </div>
  );
}

/** Skeleton grid shown while the server loads the data (and by app/teams/loading.tsx). */
export function TeamsBoardSkeleton() {
  return (
    <div className="teams-grid">
      {teamsConfig.map((team) => (
        <TeamCard
          key={team.id}
          teamId={team.id}
          name={team.name}
          league={team.league}
          leagueSub={team.leagueSub}
          icon={team.icon}
          data={EMPTY_TEAM_DATA}
          loading
        />
      ))}
    </div>
  );
}
