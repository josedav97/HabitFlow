import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import {
  formatFullDateFromKey,
  formatMonthYearFromKey,
  getMonthGridKeys,
  getMonthStartKey,
  parseDateKey,
} from '@/core/utils/date';
import type { Habit, HabitEntry } from '@/features/habits/types';
import { WEEKDAYS } from '@/features/habits/types';
import {
  getCalendarDayLabel,
  getCalendarDaySummary,
  type CalendarDaySummary,
} from '../calendarFormat';

export interface MonthCalendarProps {
  monthKey: string;
  todayKey: string;
  selectedDate: string;
  habits: readonly Habit[];
  entries: readonly HabitEntry[];
  onSelectDate: (dateKey: string) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
}

function DayIndicator({ summary }: { summary: CalendarDaySummary }) {
  if (summary.total === 0) return null;

  const complete = summary.completed === summary.total;
  const percent = Math.round(summary.ratio * 100);

  return (
    <span
      aria-hidden="true"
      className="mt-auto block h-1 w-full overflow-hidden rounded-full bg-surface-strong"
    >
      <span
        className={cn(
          'block h-full rounded-full transition-all duration-300',
          summary.isFuture ? 'bg-line-strong' : complete ? 'bg-success' : 'bg-accent',
        )}
        style={{ width: `${summary.isFuture ? 100 : percent}%` }}
      />
    </span>
  );
}

/** Calendario mensual interactivo con indicadores de progreso por día. */
export function MonthCalendar({
  monthKey,
  todayKey,
  selectedDate,
  habits,
  entries,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
  onToday,
}: MonthCalendarProps) {
  const gridKeys = getMonthGridKeys(monthKey);
  const monthStart = getMonthStartKey(monthKey);
  const monthDate = parseDateKey(monthStart);
  const month = monthDate.getMonth();
  const year = monthDate.getFullYear();

  return (
    <section
      aria-labelledby="month-calendar-title"
      className="min-w-0 rounded-[28px] border border-line bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPreviousMonth}
            aria-label="Mes anterior"
            className="inline-flex size-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <h2
            id="month-calendar-title"
            aria-live="polite"
            className="min-w-36 text-center text-base font-bold tracking-tight text-ink sm:min-w-44"
          >
            {formatMonthYearFromKey(monthKey)}
          </h2>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Mes siguiente"
            className="inline-flex size-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
        <Button variant="secondary" size="sm" onClick={onToday}>
          Hoy
        </Button>
      </div>

      <div
        aria-hidden="true"
        className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-ink-faint sm:text-[11px]"
      >
        {WEEKDAYS.map((weekday) => (
          <span key={weekday.value}>{weekday.abbr}</span>
        ))}
      </div>

      <div role="group" aria-label="Días del mes" className="mt-1 grid grid-cols-7 gap-1">
        {gridKeys.map((dateKey) => {
          const summary = getCalendarDaySummary(habits, entries, dateKey, todayKey);
          const date = parseDateKey(dateKey);
          const inMonth = date.getMonth() === month && date.getFullYear() === year;
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const label = getCalendarDayLabel(summary, formatFullDateFromKey(dateKey));

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              aria-label={label}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              className={cn(
                'relative flex min-h-[52px] flex-col items-stretch rounded-xl border p-1.5 text-left transition-all duration-150 sm:min-h-[60px] sm:p-2',
                !inMonth && 'border-transparent bg-surface-muted/40 text-ink-faint hover:bg-surface-muted',
                inMonth &&
                  !isSelected &&
                  'bg-surface hover:border-line-strong hover:bg-surface-muted',
                inMonth &&
                  !isSelected &&
                  (isToday ? 'border-accent-line' : 'border-line'),
                isSelected && 'border-accent bg-accent-soft ring-2 ring-accent',
              )}
            >
              <span className="flex items-center justify-between gap-1">
                <span
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums',
                    isToday && 'bg-accent text-white',
                    !isToday && inMonth && 'text-ink-soft',
                  )}
                >
                  {date.getDate()}
                </span>
                {summary.relapses > 0 ? (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-danger"
                    title="Recaída registrada"
                  />
                ) : null}
              </span>
              <DayIndicator summary={summary} />
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          Día completado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
          Progreso parcial
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-danger" />
          Recaída
        </span>
      </p>
    </section>
  );
}
