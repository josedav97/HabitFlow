import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { formatLongDateFromKey } from '@/core/utils/date';
import { HabitIcon } from '@/features/habits/components/HabitIcon';
import { getScheduledHabits, getTodayStatus } from '@/features/habits/habitFormat';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';

export interface TodaySummaryCardProps {
  onOpenHabits: () => void;
}

const MAX_VISIBLE_HABITS = 5;

/** Resumen de solo lectura de los hábitos de hoy para el panel principal. */
export function TodaySummaryCard({ onOpenHabits }: TodaySummaryCardProps) {
  const { activeHabits, entries, status, error, reload } = useHabits();
  const today = useToday();

  const scheduledHabits = getScheduledHabits(activeHabits, today);
  const doneCount = scheduledHabits.filter(
    (habit) => getTodayStatus(habit, entries, today) === 'done',
  ).length;
  const allDone = scheduledHabits.length > 0 && doneCount === scheduledHabits.length;
  const remaining = scheduledHabits.length - doneCount;
  const progressPercent =
    scheduledHabits.length > 0 ? Math.round((doneCount / scheduledHabits.length) * 100) : 0;
  const visibleHabits = scheduledHabits.slice(0, MAX_VISIBLE_HABITS);
  const hiddenCount = scheduledHabits.length - visibleHabits.length;

  return (
    <section
      aria-labelledby="today-summary-title"
      className="rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <CalendarCheck aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 id="today-summary-title" className="text-base font-bold text-ink">
              Hoy
            </h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              {formatLongDateFromKey(today)}
            </p>
          </div>
        </div>
        {status === 'ready' ? (
          <Button variant="secondary" size="sm" onClick={onOpenHabits}>
            {activeHabits.length === 0 ? 'Crear un hábito' : 'Ver mis hábitos'}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
      </div>

      {status === 'loading' ? (
        <div aria-busy="true" aria-label="Cargando hábitos de hoy" className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-12 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      ) : status === 'error' ? (
        <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl bg-danger-soft px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-danger-strong">
            {error ?? 'No se pudieron cargar tus hábitos.'}
          </p>
          <Button variant="secondary" size="sm" onClick={reload}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Reintentar
          </Button>
        </div>
      ) : activeHabits.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-6 text-center text-sm leading-relaxed text-ink-muted">
          Todavía no tienes hábitos activos. Crea el primero para empezar a marcar tu día a día.
        </p>
      ) : scheduledHabits.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-6 text-center text-sm leading-relaxed text-ink-muted">
          Hoy no tienes hábitos programados. Disfruta el descanso y vuelve mañana.
        </p>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,15rem)_1fr] lg:items-center">
          <div className="rounded-2xl bg-surface-muted p-4 ring-1 ring-line">
            <p className="text-3xl font-extrabold tracking-tight text-ink">
              <span className={allDone ? 'text-success-strong' : undefined}>{doneCount}</span>
              <span className="text-lg font-bold text-ink-faint">
                {' '}
                / {scheduledHabits.length}
              </span>
            </p>
            <p className="mt-0.5 text-sm font-semibold text-ink-soft">completados hoy</p>
            <div
              role="progressbar"
              aria-label="Progreso de hoy"
              aria-valuemin={0}
              aria-valuemax={scheduledHabits.length}
              aria-valuenow={doneCount}
              className="mt-3 h-2 overflow-hidden rounded-full bg-surface-strong"
            >
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  allDone ? 'bg-success' : 'bg-linear-to-r from-brand-500 to-brand-600',
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {allDone ? (
              <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-success-strong">
                <CheckCircle2 aria-hidden="true" className="size-3.5" />
                ¡Día completado!
              </p>
            ) : (
              <p className="mt-2.5 text-xs text-ink-muted">
                {remaining === 1
                  ? 'Te queda 1 hábito por hacer.'
                  : `Te quedan ${remaining} hábitos por hacer.`}
              </p>
            )}
          </div>

          <div>
            <ul className="space-y-1.5">
              {visibleHabits.map((habit) => {
                const habitStatus = getTodayStatus(habit, entries, today);
                return (
                  <li
                    key={habit.id}
                    className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-3 py-2"
                  >
                    <HabitIcon icon={habit.icon} tone={habit.tone} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                      {habit.name}
                    </span>
                    {habitStatus === 'done' ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-success-strong">
                        <CheckCircle2 aria-hidden="true" className="size-3.5" />
                        {habit.kind === 'quit' ? 'Día limpio' : 'Hecho'}
                      </span>
                    ) : habitStatus === 'relapse' ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-danger-strong">
                        <TriangleAlert aria-hidden="true" className="size-3.5" />
                        Recaída
                      </span>
                    ) : (
                      <span className="shrink-0 text-[11px] font-medium text-ink-faint">
                        Pendiente
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            {hiddenCount > 0 ? (
              <p className="mt-2 px-1 text-xs text-ink-faint">
                y {hiddenCount} {hiddenCount === 1 ? 'hábito más' : 'hábitos más'} hoy.
              </p>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
