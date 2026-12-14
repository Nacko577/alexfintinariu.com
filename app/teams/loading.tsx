// Shown instantly when navigating to /teams (e.g. from the home-page teaser),
// while the server renders the page.
import TeamsPageShell from '@/components/Teams/TeamsPageShell';
import { TeamsBoardSkeleton } from '@/components/Teams/TeamsBoard';

export default function TeamsLoading() {
  return (
    <TeamsPageShell>
      <TeamsBoardSkeleton />
    </TeamsPageShell>
  );
}
