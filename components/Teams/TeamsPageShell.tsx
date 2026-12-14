// Page frame shared by app/teams/page.tsx and app/teams/loading.tsx.
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function TeamsPageShell({ children }: { children: React.ReactNode }) {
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
            {children}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
