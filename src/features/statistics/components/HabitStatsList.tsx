import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { HabitIcon } from '@/features/habits/components/HabitIcon';
import { getHabitScheduleSummary } from '@/features/habits/habitFormat';
import type { Habit } from '@/features/habits/types';
import {
  formatRatePercent,
  getComparisonLabel,
  type HabitPeriodStats,
  type StatisticsPeriodType,
} from '../statisticsLogic';

export interface HabitStatsListProps {
  habits: readonly Habit[];
  byHabit: readonly HabitPeriodStats[];
  previousByHabit: ReadonlyMap<string, HabitPeriodStats>;
  periodType: StatisticsPeriodType;
}

function getDelta(current: HabitPeriodStats, previous: HabitPeriodStats | undefined): number | null {
  if (current.rate === null || !previous || previous.rate === null) return null;
  return Math.round(current.rate * 100) - Math.round(previous.rate * 100);
}

/** Cumplimiento detallado de cada hábito con datos en el periodo. */
export function HabitStatsList({
  habits,
  byHabit,
  previousByHabit,
  periodType,
}: HabitStatsListProps) {
  const habitById = new Map(habits.map((habit) => [habit.id, habit] as const));

  return (
    <section aria-labelledby="habit-stats-title" className="space-y-4">
      <div>
        <h2 id="habit-stats-title" className="text-lg font-bold tracking-tight text-ink">
          Cumplimiento por hábito
        </h2>
        <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Porcentaje de días u objetivos completados frente a los programados en el periodo. Los
          hábitos archivados conservan su historial hasta la fecha de archivo.
        </p>
      </div>

      {byHabit.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
          <p className="text-sm font-semibold text-ink">Sin datos en este periodo</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink-muted">
            No hubo hábitos activos ni registros en estas fechas. Prueba con otro periodo o vuelve
            al actual.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {byHabit.map((item) => {
            const habit = habitById.get(item.habitId);
            if (!habit) return null;
            const percent = Math.round((item.rate ?? 0) * 100);
            const delta = getDelta(item, previousByHabit.get(item.habitId));
            const archived = habit.status === 'archived';

            return (
              <li
                key={item.habitId}
                className="rounded-[24px] border border-line bg-surface p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <HabitIcon icon={habit.icon} tone={habit.tone} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className="min-w-0 truncate text-sm font-bold tracking-tight text-ink"
                          title={habit.name}
                        >
                          {habit.name}
                        </h3>
                        {archived ? (
                          <span className="shrink-0 rounded-full bg-surface-strong px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-muted ring-1 ring-line">
                            Archivado
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">
                        {getHabitScheduleSummary(habit)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                        <span>
                          <strong className="font-bold text-ink-soft">
                            {item.completed} de {item.expected}
                          </strong>{' '}
                          completados
                        </span>
                        {item.missed > 0 ? (
                          <span>{item.missed} sin completar</span>
                        ) : null}
                        {item.relapses > 0 ? (
                          <span className="font-medium text-danger-strong">
                            {item.relapses} {item.relapses === 1 ? 'recaída' : 'recaídas'}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                    <div className="flex items-baseline gap-2">
                      <p className="text-2xl font-extrabold tracking-tight text-ink">
                        {formatRatePercent(item.rate)}
                      </p>
                      {delta !== null ? (
                        <span
                          className={
                            delta > 0
                              ? 'inline-flex items-center gap-0.5 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-bold text-success-strong ring-1 ring-success/20'
                              : delta < 0
                                ? 'inline-flex items-center gap-0.5 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-strong ring-1 ring-danger/20'
                                : 'inline-flex items-center gap-0.5 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-ink-muted ring-1 ring-line'
                          }
                        >
                          {delta > 0 ? (
                            <TrendingUp aria-hidden="true" className="size-3" />
                          ) : delta < 0 ? (
                            <TrendingDown aria-hidden="true" className="size-3" />
                          ) : (
                            <Minus aria-hidden="true" className="size-3" />
                          )}
                          {delta > 0 ? `+${delta}` : delta} pts
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-ink-faint">
                      {delta === null
                        ? 'Sin datos anteriores'
                        : getComparisonLabel(periodType)}
                    </p>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={`Cumplimiento de ${habit.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-surface-strong"
                >
                  <div
                    className={
                      percent >= 67
                        ? 'h-full rounded-full bg-success'
                        : percent >= 34
                          ? 'h-full rounded-full bg-accent'
                          : 'h-full rounded-full bg-danger/70'
                    }
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
