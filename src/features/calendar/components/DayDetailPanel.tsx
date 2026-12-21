import { CalendarCheck, CheckCircle2, Clock3, TriangleAlert } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { formatFullDateFromKey } from '@/core/utils/date';
import { HabitIcon } from '@/features/habits/components/HabitIcon';
import { getHabitScheduleSummary, getKindLabel } from '@/features/habits/habitFormat';
import type { Habit, HabitEntry } from '@/features/habits/types';
import { getCalendarDayHabits, getCalendarDaySummary } from '../calendarFormat';

export interface DayDetailPanelProps {
  dateKey: string;
  todayKey: string;
  habits: readonly Habit[];
  entries: readonly HabitEntry[];
}

type DayStatus = 'done' | 'relapse' | 'pending' | 'scheduled';

function statusOf(
  entry: HabitEntry | null,
  isFuture: boolean,
): DayStatus {
  if (entry?.status === 'relapse') return 'relapse';
  if (entry?.status === 'completed') return 'done';
  return isFuture ? 'scheduled' : 'pending';
}

const statusStyles: Record<DayStatus, string> = {
  done: 'bg-success-soft text-success-strong',
  relapse: 'bg-danger-soft text-danger-strong',
  pending: 'bg-surface-strong text-ink-muted',
  scheduled: 'bg-accent-soft text-accent-strong',
};

/** Detalle de solo lectura de un día: hábitos, estado y notas de recaída. */
export function DayDetailPanel({
  dateKey,
  todayKey,
  habits,
  entries,
}: DayDetailPanelProps) {
  const items = getCalendarDayHabits(habits, entries, dateKey);
  const summary = getCalendarDaySummary(habits, entries, dateKey, todayKey);
  const isToday = dateKey === todayKey;

  return (
    <section
      aria-labelledby="day-detail-title"
      className="min-w-0 rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="day-detail-title" className="text-base font-bold tracking-tight text-ink">
            Detalle del día
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {formatFullDateFromKey(dateKey)}
          </p>
        </div>
        {isToday ? (
          <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-strong ring-1 ring-accent-line">
            Hoy
          </span>
        ) : null}
      </div>

      {summary.total === 0 ? (
        <div className="mt-5 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-8 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-surface text-ink-faint shadow-sm ring-1 ring-line">
            <CalendarCheck aria-hidden="true" className="size-5" />
          </span>
          <p className="mt-1 text-sm font-semibold text-ink">Sin hábitos este día</p>
          <p className="max-w-xs text-xs leading-relaxed text-ink-muted">
            No hay hábitos programados ni registros guardados para esta fecha.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 rounded-2xl bg-surface-muted p-3 ring-1 ring-line">
            {summary.isFuture ? (
              <p className="text-sm font-semibold text-ink">
                {summary.total} {summary.total === 1 ? 'hábito programado' : 'hábitos programados'}
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">
                    {summary.completed} de {summary.total} completados
                  </p>
                  {summary.relapses > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-danger-strong">
                      <TriangleAlert aria-hidden="true" className="size-3.5" />
                      {summary.relapses} {summary.relapses === 1 ? 'recaída' : 'recaídas'}
                    </span>
                  ) : null}
                </div>
                <div
                  role="progressbar"
                  aria-label="Progreso del día"
                  aria-valuemin={0}
                  aria-valuemax={summary.total}
                  aria-valuenow={summary.completed}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-strong"
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      summary.completed === summary.total ? 'bg-success' : 'bg-accent',
                    )}
                    style={{ width: `${Math.round(summary.ratio * 100)}%` }}
                  />
                </div>
              </>
            )}
          </div>

          <ul className="mt-4 space-y-2">
            {items.map(({ habit, entry }) => {
              const status = statusOf(entry, summary.isFuture);
              return (
                <li
                  key={habit.id}
                  className="rounded-2xl border border-line-subtle bg-surface-muted/50 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <HabitIcon icon={habit.icon} tone={habit.tone} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{habit.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                        {getKindLabel(habit.kind)} · {getHabitScheduleSummary(habit)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold',
                        statusStyles[status],
                      )}
                    >
                      {status === 'done' ? (
                        <CheckCircle2 aria-hidden="true" className="size-3.5" />
                      ) : status === 'relapse' ? (
                        <TriangleAlert aria-hidden="true" className="size-3.5" />
                      ) : (
                        <Clock3 aria-hidden="true" className="size-3.5" />
                      )}
                      {status === 'done'
                        ? habit.kind === 'quit'
                          ? 'Día limpio'
                          : 'Hecho'
                        : status === 'relapse'
                          ? 'Recaída'
                          : status === 'scheduled'
                            ? 'Programado'
                            : 'Pendiente'}
                    </span>
                  </div>
                  {entry?.status === 'relapse' && entry.note ? (
                    <p className="mt-2 rounded-xl bg-danger-soft px-2.5 py-1.5 text-xs leading-relaxed text-danger-strong">
                      «{entry.note}»
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
