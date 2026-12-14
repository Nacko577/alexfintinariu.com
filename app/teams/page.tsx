'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TeamCard, { isGameToday } from '@/components/Teams/TeamCard';
import { loadTeam as fetchTeam, TeamData } from '@/lib/teams';
import { EMPTY_TEAM_DATA } from '@/lib/teamTypes';

const LIVE_REFRESH_MS = 60_000;

const teamsConfig = [
    {
      id: 'manchester-united',
      name: 'Manchester United',
      league: 'Premier League',
      leagueSub: 'England',
      icon: '/united.png',
      route: 'manutd',
    },
    {
      id: 'baltimore-orioles',
      name: 'Baltimore Orioles',
      league: 'MLB',
      leagueSub: 'AL East',
      icon: '/orioles.png',
      route: 'orioles',
    },
    {
      id: 'baltimore-ravens',
      name: 'Baltimore Ravens',
      league: 'NFL',
      leagueSub: 'AFC North',
      icon: '/ravens.png',
      route: 'ravens',
    },
    {
      id: 'la-lakers',
      name: 'LA Lakers',
      league: 'NBA',
      leagueSub: 'Western Conference',
      icon: '/lakers.png',
      route: 'lakers',
    },
];

interface TeamError {
  hasError: boolean;
  message?: string;
}

export default function TeamsPage() {
  const [teams, setTeams] = useState<Record<string, TeamData>>({});
  const [errors, setErrors] = useState<Record<string, TeamError>>({});
  const [loading, setLoading] = useState(true);

  const loadTeam = async (team: typeof teamsConfig[0], updateProgress: (increment: number) => void) => {
    try {
      const data = await fetchTeam(team.route);
      setTeams(prev => ({ ...prev, [team.id]: data }));
      setErrors(prev => ({ ...prev, [team.id]: { hasError: false } }));
      updateProgress(1);
      return true;
    } catch (error: any) {
      console.error(`Error loading ${team.name}:`, error);
      setErrors(prev => ({
        ...prev,
        [team.id]: {
          hasError: true,
          message: error?.message || 'Failed to load data',
        },
      }));
      setTeams(prev => ({ ...prev, [team.id]: EMPTY_TEAM_DATA }));
      updateProgress(1);
      return false;
    }
  };

  const loadTeams = async () => {
    setLoading(true);

    await Promise.all(
      teamsConfig.map(team => loadTeam(team, () => {}))
    );

    setLoading(false);
  };

  const retryTeam = async (teamId: string) => {
    const team = teamsConfig.find(t => t.id === teamId);
    if (!team) return;

    setErrors(prev => ({ ...prev, [teamId]: { hasError: false } }));
    await loadTeam(team, () => {});
  };

  const refreshTeam = async (teamId: string) => {
    const team = teamsConfig.find(t => t.id === teamId);
    if (!team) return;

    try {
      // Add minimum delay to show "Updating..." state
      const [data] = await Promise.all([
        fetchTeam(team.route),
        new Promise(resolve => setTimeout(resolve, 800)) // Minimum 800ms delay
      ]);
      
      setTeams(prev => ({ ...prev, [teamId]: data }));
      setErrors(prev => ({ ...prev, [teamId]: { hasError: false } }));
    } catch (error: any) {
      console.error(`Error refreshing ${team.name}:`, error);
      setErrors(prev => ({
        ...prev,
        [teamId]: {
          hasError: true,
          message: error?.message || 'Failed to refresh data',
        },
      }));
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  // While any team has a game in progress, quietly re-fetch it every minute.
  const liveTeamIds = teamsConfig.filter(t => teams[t.id]?.liveGame).map(t => t.id).join(',');
  useEffect(() => {
    if (!liveTeamIds) return;
    const timer = setInterval(() => {
      for (const id of liveTeamIds.split(',')) {
        const team = teamsConfig.find(t => t.id === id);
        if (!team) continue;
        fetchTeam(team.route)
          .then(data => setTeams(prev => ({ ...prev, [id]: data })))
          .catch(err => console.warn(`Live refresh failed for ${team.name}:`, err));
      }
    }, LIVE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [liveTeamIds]);

  // Once loaded, bring teams that are playing to the front: live, then game today, then the usual order.
  const priority = (id: string) => {
    const d = teams[id];
    if (d?.liveGame) return 0;
    if (isGameToday(d?.nextGame ?? null)) return 1;
    return 2;
  };
  const orderedTeams = loading
    ? teamsConfig
    : [...teamsConfig].sort((a, b) => priority(a.id) - priority(b.id));

  return (
    <>
      <Header />
      <main>
        <section className="teams-section">
          <div className="container">
            <div className="teams-page-header">
              <h1 className="section-title">My Teams</h1>
              <p className="section-subtitle">Schedules, standings, and latest results of all my favorite sports teams!</p>
            </div>

            {teamsConfig.length === 0 ? (
              <div className="empty-state">
                <p>No teams configured</p>
              </div>
            ) : (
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
                    loading={loading}
                    error={errors[team.id]}
                    onRetry={() => retryTeam(team.id)}
                    onRefresh={() => refreshTeam(team.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
