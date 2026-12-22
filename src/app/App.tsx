import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { ToastProvider } from '@/components/ui/toast/ToastProvider';
import { AchievementsProvider } from '@/features/achievements/AchievementsProvider';
import { AchievementsPage } from '@/features/achievements/pages/AchievementsPage';
import { AppShell } from '@/components/layout/AppShell';
import { CalendarPage } from '@/features/calendar/pages/CalendarPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { HabitsProvider } from '@/features/habits/HabitsProvider';
import { HabitsPage } from '@/features/habits/pages/HabitsPage';
import { ThemeProvider } from '@/features/preferences/ThemeProvider';
import { Onboarding } from '@/features/profiles/components/Onboarding';
import { ProfilesPage } from '@/features/profiles/pages/ProfilesPage';
import { ProfilesProvider } from '@/features/profiles/ProfilesProvider';
import { useProfiles } from '@/features/profiles/useProfiles';
import { RemindersProvider } from '@/features/reminders/RemindersProvider';
import { StatisticsPage } from '@/features/statistics/pages/StatisticsPage';
import { useHashRoute } from './useHashRoute';

function SplashScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-6 text-center">
      <Logo className="animate-pulse" />
      <p className="text-sm font-medium text-ink-muted">Preparando tu espacio…</p>
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-[28px] border border-line bg-surface p-8 text-center shadow-card-lg">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle aria-hidden="true" className="size-7" />
        </div>
        <h1 className="mt-5 text-xl font-bold tracking-tight text-ink">
          No pudimos abrir tus datos
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{message}</p>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Comprueba que tu navegador permite el almacenamiento local (por ejemplo, fuera del modo
          privado) y vuelve a intentarlo.
        </p>
        <Button className="mt-6 w-full" onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="size-4" />
          Reintentar
        </Button>
      </div>
    </div>
  );
}

function AppContent() {
  const { status, error, profiles, reload } = useProfiles();
  const [view, navigate] = useHashRoute();

  if (status === 'loading') return <SplashScreen />;
  if (status === 'error') {
    return <ErrorScreen message={error ?? 'Error desconocido.'} onRetry={() => void reload()} />;
  }
  if (profiles.length === 0) {
    return <Onboarding onCreated={() => navigate('dashboard')} />;
  }

  return (
    <AppShell currentView={view} onNavigate={navigate}>
      {view === 'dashboard' ? (
        <DashboardPage onNavigate={navigate} />
      ) : view === 'habits' ? (
        <HabitsPage />
      ) : view === 'calendar' ? (
        <CalendarPage onNavigate={navigate} />
      ) : view === 'statistics' ? (
        <StatisticsPage onNavigate={navigate} />
      ) : view === 'achievements' ? (
        <AchievementsPage onNavigate={navigate} />
      ) : (
        <ProfilesPage />
      )}
    </AppShell>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ProfilesProvider>
          <HabitsProvider>
            <RemindersProvider>
              <AchievementsProvider>
                <AppContent />
              </AchievementsProvider>
            </RemindersProvider>
          </HabitsProvider>
        </ProfilesProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
