// Client-side loader for the teams page. All shaping happens in /api/teams/[team].
import type { TeamData } from './teamTypes';

export type { TeamData } from './teamTypes';

export async function loadTeam(route: string): Promise<TeamData> {
  const response = await fetch(`/api/teams/${route}?t=${Date.now()}`, { cache: 'no-store' });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || `API error: ${response.status}`);
  }

  return response.json();
}
