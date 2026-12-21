import { ArrowRight, Flame, Medal, RefreshCw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getStreakOverview } from '@/features/habits/habitStreak';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';
import { STREAK_BADGES } from '../achievementCatalog';
import { useAchievements } from '../useAchievements';

export interface AchievementsSummaryCardProps {
  onOpenAchievements: () => void;
}

/** Resumen compacto de rachas, récords e insignias para el panel principal. */
export function AchievementsSummaryCard({
  onOpenAchievements,
}: AchievementsSummaryCardProps) {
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

  const overview = getStreakOverview(habits, entries, today);
  const unlockedThresholds = new Set(
    achievements.map((achievement) => achievement.thresholdDays),
  );
  const unlockedCount = STREAK_BADGES.filter((badge) =>
    unlockedThresholds.has(badge.days),
  ).length;

  return (
    <section
      aria-labelledby="achievements-summary-title"
      className="rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Trophy aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 id="achievements-summary-title" className="text-base font-bold text-ink">
              Logros y rachas
            </h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Tus récords personales e insignias por constancia.
            </p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={onOpenAchievements}>
          Ver mis logros
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Cargando logros"
          className="mt-5 grid grid-cols-3 gap-3"
        >
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      ) : isError ? (
        <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl bg-danger-soft px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-danger-strong">
            {errorMessage ?? 'No se pudieron cargar tus logros.'}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              reloadHabits();
              reloadAchievements();
            }}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Reintentar
          </Button>
        </div>
      ) : habits.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-5 text-center text-sm leading-relaxed text-ink-muted">
          Crea tu primer hábito para empezar a construir tu racha y desbloquear insignias.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="min-w-0 rounded-2xl bg-surface-muted px-3 py-3 ring-1 ring-line">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              <Flame aria-hidden="true" className="size-3.5 text-accent" />
              <span className="truncate">Racha actual</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {overview.bestCurrent.days}
              <span className="ml-1 text-xs font-semibold text-ink-muted">
                {overview.bestCurrent.days === 1 ? 'día' : 'días'}
              </span>
            </p>
          </div>
          <div className="min-w-0 rounded-2xl bg-surface-muted px-3 py-3 ring-1 ring-line">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              <Trophy aria-hidden="true" className="size-3.5 text-success" />
              <span className="truncate">Récord</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {overview.bestRecord.days}
              <span className="ml-1 text-xs font-semibold text-ink-muted">
                {overview.bestRecord.days === 1 ? 'día' : 'días'}
              </span>
            </p>
          </div>
          <div className="min-w-0 rounded-2xl bg-surface-muted px-3 py-3 ring-1 ring-line">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              <Medal aria-hidden="true" className="size-3.5 text-accent" />
              <span className="truncate">Insignias</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {unlockedCount}
              <span className="ml-1 text-xs font-semibold text-ink-muted">
                / {STREAK_BADGES.length}
              </span>
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
