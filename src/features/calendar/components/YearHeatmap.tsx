import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { formatFullDateFromKey } from '@/core/utils/date';
import type { Habit, HabitEntry } from '@/features/habits/types';
import {
  getCalendarDayLabel,
  getCalendarDaySummary,
  getCalendarIntensity,
  getYearMonthLabels,
  getYearWeeks,
  type CalendarDaySummary,
  type CalendarIntensity,
} from '../calendarFormat';

export interface YearHeatmapProps {
  year: number;
  todayKey: string;
  selectedDate: string;
  habits: readonly Habit[];
  entries: readonly HabitEntry[];
  onSelectDate: (dateKey: string) => void;
  onPreviousYear: () => void;
  onNextYear: () => void;
  onCurrentYear: () => void;
}

const intensityClasses: Record<CalendarIntensity, string> = {
  0: 'bg-surface-strong',
  1: 'bg-success/20',
  2: 'bg-success/40',
  3: 'bg-success/65',
  4: 'bg-success',
};

const WEEKDAY_ROWS = ['Lun', '', 'Mié', '', 'Vie', '', ''];

/** Mapa anual de actividad al estilo de las contribuciones de GitHub. */
export function YearHeatmap({
  year,
  todayKey,
  selectedDate,
  habits,
  entries,
  onSelectDate,
  onPreviousYear,
  onNextYear,
  onCurrentYear,
}: YearHeatmapProps) {
  const weeks = useMemo(() => getYearWeeks(year), [year]);
  const monthLabels = useMemo(() => getYearMonthLabels(year, weeks), [year, weeks]);

  const summaries = useMemo(() => {
    const map = new Map<string, CalendarDaySummary>();
    for (const week of weeks) {
      for (const day of week) {
        if (!day.inYear) continue;
        map.set(
          day.dateKey,
          getCalendarDaySummary(habits, entries, day.dateKey, todayKey),
        );
      }
    }
    return map;
  }, [weeks, habits, entries, todayKey]);

  const totals = useMemo(() => {
    let activeDays = 0;
    let relapses = 0;
    for (const summary of summaries.values()) {
      if (summary.completed > 0) activeDays += 1;
      relapses += summary.relapses;
    }
    return { activeDays, relapses };
  }, [summaries]);

  const summaryParts: string[] = [];
  if (totals.activeDays > 0) {
    summaryParts.push(
      `${totals.activeDays} ${
        totals.activeDays === 1 ? 'día con actividad' : 'días con actividad'
      }`,
    );
  }
  if (totals.relapses > 0) {
    summaryParts.push(
      `${totals.relapses} ${totals.relapses === 1 ? 'recaída' : 'recaídas'}`,
    );
  }
  const summaryText =
    summaryParts.length === 0
      ? 'Todavía no hay días con hábitos completados este año.'
      : `${summaryParts.join(' · ')}.`;

  const columnStep = 18;

  return (
    <section
      aria-labelledby="year-calendar-title"
      className="min-w-0 rounded-[28px] border border-line bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPreviousYear}
            aria-label="Año anterior"
            className="inline-flex size-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <h2
            id="year-calendar-title"
            aria-live="polite"
            className="min-w-20 text-center text-base font-bold tracking-tight text-ink"
          >
            {year}
          </h2>
          <button
            type="button"
            onClick={onNextYear}
            aria-label="Año siguiente"
            className="inline-flex size-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
        <Button variant="secondary" size="sm" onClick={onCurrentYear}>
          Este año
        </Button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink-muted">{summaryText}</p>

      <div className="mt-5 overflow-x-auto pb-2">
        <div className="min-w-max">
          <div
            aria-hidden="true"
            className="relative ml-9 h-4"
            style={{ width: `${weeks.length * columnStep - 4}px` }}
          >
            {monthLabels.map((item) => (
              <span
                key={item.month}
                className="absolute text-[10px] font-semibold capitalize text-ink-faint"
                style={{ left: `${item.weekIndex * columnStep}px` }}
              >
                {item.label}
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <div
              aria-hidden="true"
              className="grid shrink-0 grid-rows-7 gap-1 text-[9px] font-medium text-ink-faint"
            >
              {WEEKDAY_ROWS.map((label, index) => (
                <span key={index} className="flex h-3.5 items-center">
                  {label}
                </span>
              ))}
            </div>

            <div
              role="group"
              aria-label={`Actividad de ${year}`}
              className="grid grid-flow-col grid-rows-7 gap-1"
            >
              {weeks.flatMap((week) =>
                week.map((day) => {
                  if (!day.inYear) {
                    return <span key={day.dateKey} aria-hidden="true" className="size-3.5" />;
                  }
                  const summary =
                    summaries.get(day.dateKey) ??
                    getCalendarDaySummary(habits, entries, day.dateKey, todayKey);
                  const label = getCalendarDayLabel(
                    summary,
                    formatFullDateFromKey(day.dateKey),
                  );
                  const intensity = getCalendarIntensity(summary);
                  const isToday = day.dateKey === todayKey;
                  const isSelected = day.dateKey === selectedDate;
                  const ringClass = isSelected
                    ? 'ring-2 ring-accent'
                    : summary.relapses > 0
                      ? 'ring-1 ring-danger'
                      : isToday
                        ? 'ring-1 ring-ink'
                        : '';

                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      onClick={() => onSelectDate(day.dateKey)}
                      aria-label={label}
                      title={label}
                      className={cn(
                        'size-3.5 rounded-[3px] transition-transform duration-150 hover:scale-125',
                        intensityClasses[intensity],
                        ringClass,
                      )}
                    />
                  );
                }),
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-ink-faint">
            <span>Menos</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <span
                key={level}
                aria-hidden="true"
                className={cn(
                  'size-3 rounded-[3px]',
                  intensityClasses[level as CalendarIntensity],
                )}
              />
            ))}
            <span>Más</span>
          </div>
        </div>
      </div>

      <p className="mt-1 text-[11px] text-ink-faint sm:hidden">
        Desliza horizontalmente para recorrer todo el año.
      </p>
    </section>
  );
}
