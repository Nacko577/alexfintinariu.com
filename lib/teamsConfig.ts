// The teams shown on /teams and in the home-page teaser.
export interface TeamConfig {
  id: string; // also the card's data-team value (drives team colors in teams.css)
  route: string; // /api/teams/{route}
  name: string;
  shortName: string;
  league: string;
  leagueSub: string;
  icon: string;
}

export const teamsConfig: TeamConfig[] = [
  {
    id: 'manchester-united',
    route: 'manutd',
    name: 'Manchester United',
    shortName: 'Man United',
    league: 'Premier League',
    leagueSub: 'England',
    icon: '/united.png',
  },
  {
    id: 'baltimore-orioles',
    route: 'orioles',
    name: 'Baltimore Orioles',
    shortName: 'Orioles',
    league: 'MLB',
    leagueSub: 'AL East',
    icon: '/orioles.png',
  },
  {
    id: 'baltimore-ravens',
    route: 'ravens',
    name: 'Baltimore Ravens',
    shortName: 'Ravens',
    league: 'NFL',
    leagueSub: 'AFC North',
    icon: '/ravens.png',
  },
  {
    id: 'la-lakers',
    route: 'lakers',
    name: 'LA Lakers',
    shortName: 'Lakers',
    league: 'NBA',
    leagueSub: 'Western Conference',
    icon: '/lakers.png',
  },
];
