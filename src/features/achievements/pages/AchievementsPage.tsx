import {
  AlertTriangle,
  Flame,
  Medal,
  Plus,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { getStreakOverview } from '@/features/habits/habitStreak';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';
import type { AppView } from '@/app/navigation';
import { STREAK_BADGES } from '../achievementCatalog';
import { getMotivationalMessage } from '../motivation';
import { useAchievements } from '../useAchievements';
import { BadgeGrid } from '../components/BadgeGrid';
import { HabitStreaksSection } from '../components/HabitStreaksSection';

export interface AchievementsPageProps {
  onNavigate: (view: AppView) => void;
}

export function AchievementsPage({ onNavigate }: AchievementsPageProps) {
  const {
    habits,
    entries,
    status: habitsStatus,
    error: habitsError,
    reload: reloadHabits,
  } = useHabits();
  const {
    achievements,
    status: achievementsStatus,
    error: achievementsError,
    reload: reloadAchievements,
  } = useAchievements();
  const today = useToday();

  const loading = habitsStatus === 'loading' || achievementsStatus === 'loading';
  const isError = habitsStatus === 'error' || achievementsStatus === 'error';
  const errorMessage = habitsError ?? achievementsError;

  const overview = useMemo(
    () => getStreakOverview(habits, entries, today),
    [habits, entries, today],
  );
  const activeHabits = useMemo(
    () => habits.filter((habit) => habit.status === 'active'),
    [habits],
  );
  const unlockedThresholds = useMemo(
    () => new Set(achievements.map((achievement) => achievement.thresholdDays)),
    [achievements],
  );
  const unlockedCount = STREAK_BADGES.filter((badge) =>
    unlockedThresholds.has(badge.days),
  ).length;
  const motivation = getMotivationalMessage({
    activeHabits: activeHabits.length,
    currentStreak: overview.bestCurrent.days,
    bestStreak: overview.bestRecord.days,
    unlockedBadges: unlockedCount,
    hasRelapses: entries.some((entry) => entry.status === 'relapse'),
  });

  const handleRetry = () => {
    reloadHabits();
    reloadAchievements();
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Logros</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
          Tus rachas, récords personales e insignias, calculados a partir de los registros reales
          de este perfil.
        </p>
      </header>

      {isError ? (
        <div
          role="alert"
          className="flex flex-col items-center rounded-[28px] border border-danger/30 bg-danger-soft px-6 py-12 text-center"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-surface text-danger shadow-card">
            <AlertTriangle aria-hidden="true" className="size-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold tracking-tight text-ink">
            No pudimos cargar tus logros
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            {errorMessage ?? 'Ha ocurrido un error inesperado al leer tus datos.'}
          </p>
          <Button className="mt-5" onClick={handleRetry}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Reintentar
          </Button>
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Cargando logros" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="h-28 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-28 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-28 animate-pulse rounded-[24px] border border-line bg-surface" />
          </div>
          <div className="h-24 animate-pulse rounded-[28px] border border-line bg-surface" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="h-52 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-52 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-52 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-52 animate-pulse rounded-[24px] border border-line bg-surface" />
          </div>
        </div>
      ) : habits.length === 0 ? (
        <section className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 text-center shadow-card sm:px-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-24 size-64 rounded-full bg-brand-300/20 blur-3xl dark:bg-brand-600/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 size-64 rounded-full bg-fuchsia-300/20 blur-3xl dark:bg-fuchsia-600/10"
          />
          <div className="relative">
            <div className="mx-auto flex size-16 items-center justify-center rounded-[1.5rem] bg-accent-soft text-accent ring-1 ring-accent-line">
              <Trophy aria-hidden="true" className="size-7" />
            </div>
            <h2 className="mt-5 text-xl font-bold tracking-tight text-ink">
              Tus logros empiezan con un hábito
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              Aún no hay hábitos que celebrar. Crea uno y empieza a construir tu racha: cada día
              cuenta para tus récords e insignias.
            </p>
            <Button className="mt-6" onClick={() => onNavigate('habits')}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Ir a mis hábitos
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section
            aria-label="Resumen de logros"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <article className="rounded-[24px] border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <Flame aria-hidden="true" className="size-5" />
                </span>
                <h2 className="text-sm font-bold text-ink">Racha actual</h2>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
                {overview.bestCurrent.days}
                <span className="ml-1.5 text-sm font-semibold text-ink-muted">
                  {overview.bestCurrent.days === 1 ? 'día' : 'días'}
                </span>
              </p>
              <p className="mt-1 truncate text-xs text-ink-muted">
                {overview.bestCurrent.habit
                  ? `«${overview.bestCurrent.habit.name}»`
                  : 'Sin racha activa todavía'}
              </p>
            </article>

            <article className="rounded-[24px] border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
                  <Trophy aria-hidden="true" className="size-5" />
                </span>
                <h2 className="text-sm font-bold text-ink">Récord personal</h2>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
                {overview.bestRecord.days}
                <span className="ml-1.5 text-sm font-semibold text-ink-muted">
                  {overview.bestRecord.days === 1 ? 'día' : 'días'}
                </span>
              </p>
              <p className="mt-1 truncate text-xs text-ink-muted">
                {overview.bestRecord.habit
                  ? `«${overview.bestRecord.habit.name}»`
                  : 'Aún sin registros'}
              </p>
            </article>

            <article className="rounded-[24px] border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <Medal aria-hidden="true" className="size-5" />
                </span>
                <h2 className="text-sm font-bold text-ink">Insignias</h2>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
                {unlockedCount}
                <span className="ml-1.5 text-sm font-semibold text-ink-muted">
                  / {STREAK_BADGES.length}
                </span>
              </p>
              <p className="mt-1 truncate text-xs text-ink-muted">
                {achievements.length === 0
                  ? 'Aún sin insignias'
                  : `${achievements.length} ${achievements.length === 1 ? 'logro conseguido' : 'logros conseguidos'}`}
              </p>
            </article>
          </section>

          <section
            aria-label="Mensaje motivacional"
            className="flex items-start gap-3.5 rounded-[28px] border border-accent-line bg-accent-soft/60 p-5 shadow-card sm:p-6"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-accent shadow-card ring-1 ring-accent-line">
              <Sparkles aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-strong">
                Un impulso para hoy
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-ink-soft sm:text-[15px]">
                {motivation}
              </p>
            </div>
          </section>

          <section aria-labelledby="badges-title" className="space-y-4">
            <div>
              <h2 id="badges-title" className="text-lg font-bold tracking-tight text-ink">
                Insignias
              </h2>
              <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
                Se consiguen al mantener una racha de días seguidos. Las insignias ya conseguidas
                se conservan aunque después ajustes un registro.
              </p>
            </div>
            <BadgeGrid
              achievements={achievements}
              habits={habits}
              bestOverall={overview.bestRecord.days}
            />
          </section>

          <section aria-labelledby="habit-streaks-title" className="space-y-4">
            <div>
              <h2 id="habit-streaks-title" className="text-lg font-bold tracking-tight text-ink">
                Rachas por hábito
              </h2>
              <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
                Días seguidos cumpliendo cada hábito y tu mejor marca personal. En los hábitos de
                días concretos solo cuentan los días programados.
              </p>
            </div>
            <HabitStreaksSection
              habits={habits}
              streaks={overview.byHabit}
              achievements={achievements}
            />
          </section>
        </>
      )}
    </div>
  );
}
