import {
  addDaysToKey,
  formatMonthYearFromKey,
  getIsoWeekday,
  MONTH_SHORT_NAMES,
  toDateKey,
} from '@/core/utils/date';
import { isHabitScheduledOn } from '@/features/habits/habitFormat';
import type { Habit, HabitEntry } from '@/features/habits/types';

/** Un hábito dentro de un día concreto, con su registro si existe. */
export interface CalendarDayHabit {
  habit: Habit;
  entry: HabitEntry | null;
  /** Si la programación del hábito incluye ese día de la semana. */
  scheduled: boolean;
}

/** Resumen de un día para los indicadores del calendario. */
export interface CalendarDaySummary {
  dateKey: string;
  total: number;
  completed: number;
  relapses: number;
  pending: number;
  isFuture: boolean;
  /** Proporción de hábitos completados (0–1). */
  ratio: number;
}

function localDateKeyFromTimestamp(timestamp: string): string | null {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return toDateKey(date);
}

/**
 * Un hábito cuenta para un día si ya existía y, en el caso de los archivados,
 * si todavía no se había archivado. Así el historial conserva su ventana real
 * de actividad sin mostrarlo como programado en fechas posteriores.
 */
export function wasHabitActiveOn(habit: Habit, dateKey: string): boolean {
  const createdKey = localDateKeyFromTimestamp(habit.createdAt);
  if (!createdKey || dateKey < createdKey) return false;
  if (habit.status === 'archived' && habit.archivedAt) {
    const archivedKey = localDateKeyFromTimestamp(habit.archivedAt);
    if (archivedKey && dateKey > archivedKey) return false;
  }
  return true;
}

/**
 * Hábitos relevantes para un día: los programados que ya existían y cualquier
 * hábito con un registro ese día (incluidos los archivados y los días fuera de
 * su programación habitual, como un hábito semanal completado en otro día).
 */
export function getCalendarDayHabits(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  dateKey: string,
): CalendarDayHabit[] {
  const entriesByHabit = new Map<string, HabitEntry>();
  for (const entry of entries) {
    if (entry.date === dateKey) entriesByHabit.set(entry.habitId, entry);
  }

  const result: CalendarDayHabit[] = [];
  for (const habit of habits) {
    const entry = entriesByHabit.get(habit.id) ?? null;
    const scheduled = isHabitScheduledOn(habit, dateKey);
    if (!entry && (!scheduled || !wasHabitActiveOn(habit, dateKey))) continue;
    result.push({ habit, entry, scheduled });
  }

  return result.sort(
    (a, b) =>
      a.habit.createdAt.localeCompare(b.habit.createdAt) ||
      a.habit.name.localeCompare(b.habit.name, 'es'),
  );
}

export function getCalendarDaySummary(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  dateKey: string,
  todayKey: string,
): CalendarDaySummary {
  const items = getCalendarDayHabits(habits, entries, dateKey);
  const completed = items.filter((item) => item.entry?.status === 'completed').length;
  const relapses = items.filter((item) => item.entry?.status === 'relapse').length;
  const isFuture = dateKey > todayKey;
  const pending = isFuture ? 0 : items.filter((item) => !item.entry).length;
  const total = items.length;

  return {
    dateKey,
    total,
    completed,
    relapses,
    pending,
    isFuture,
    ratio: total > 0 ? completed / total : 0,
  };
}

export type CalendarIntensity = 0 | 1 | 2 | 3 | 4;

/** Nivel de intensidad (0–4) para el mapa anual tipo contribuciones. */
export function getCalendarIntensity(summary: CalendarDaySummary): CalendarIntensity {
  if (summary.total === 0 || summary.completed === 0) return 0;
  if (summary.ratio >= 1) return 4;
  if (summary.ratio >= 2 / 3) return 3;
  if (summary.ratio >= 1 / 3) return 2;
  return 1;
}

/** Texto accesible de un día del calendario. */
export function getCalendarDayLabel(
  summary: CalendarDaySummary,
  fullDateLabel: string,
): string {
  if (summary.total === 0) {
    return `${fullDateLabel}: sin hábitos programados`;
  }
  if (summary.isFuture) {
    return `${fullDateLabel}: ${summary.total} ${
      summary.total === 1 ? 'hábito programado' : 'hábitos programados'
    }`;
  }
  const parts = [
    `${summary.completed} de ${summary.total} ${
      summary.total === 1 ? 'hábito completado' : 'hábitos completados'
    }`,
  ];
  if (summary.relapses > 0) {
    parts.push(
      `${summary.relapses} ${summary.relapses === 1 ? 'recaída' : 'recaídas'}`,
    );
  }
  return `${fullDateLabel}: ${parts.join(', ')}`;
}

export interface CalendarYearDay {
  dateKey: string;
  inYear: boolean;
}

export type CalendarWeek = CalendarYearDay[];

/** Semanas completas (lunes a domingo) que cubren un año, al estilo GitHub. */
export function getYearWeeks(year: number): CalendarWeek[] {
  const firstKey = `${year}-01-01`;
  const lastKey = `${year}-12-31`;
  const startOffset = getIsoWeekday(firstKey) - 1;
  const endOffset = 7 - getIsoWeekday(lastKey);
  const startKey = addDaysToKey(firstKey, -startOffset);
  const endKey = addDaysToKey(lastKey, endOffset);

  const weeks: CalendarWeek[] = [];
  let cursor = startKey;
  while (cursor <= endKey) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const dateKey = addDaysToKey(cursor, index);
        return { dateKey, inYear: dateKey >= firstKey && dateKey <= lastKey };
      }),
    );
    cursor = addDaysToKey(cursor, 7);
  }
  return weeks;
}

export interface YearMonthLabel {
  month: number;
  label: string;
  weekIndex: number;
}

/** Etiquetas de mes colocadas sobre la semana en la que empieza cada mes. */
export function getYearMonthLabels(
  year: number,
  weeks: readonly CalendarWeek[],
): YearMonthLabel[] {
  return MONTH_SHORT_NAMES.map((label, month) => {
    const firstKey = toDateKey(new Date(year, month, 1));
    const weekIndex = weeks.findIndex((week) =>
      week.some((day) => day.dateKey === firstKey),
    );
    return { month, label, weekIndex };
  }).filter((item) => item.weekIndex >= 0);
}

export interface HabitHistoryStats {
  completed: number;
  relapses: number;
}

export function getHabitHistory(
  entries: readonly HabitEntry[],
  habitId: string,
): HabitEntry[] {
  return entries
    .filter((entry) => entry.habitId === habitId)
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
    );
}

export function getHabitHistoryStats(
  history: readonly HabitEntry[],
): HabitHistoryStats {
  return history.reduce<HabitHistoryStats>(
    (stats, entry) => {
      if (entry.status === 'completed') stats.completed += 1;
      else stats.relapses += 1;
      return stats;
    },
    { completed: 0, relapses: 0 },
  );
}

export interface HabitHistoryGroup {
  monthKey: string;
  label: string;
  entries: HabitEntry[];
}

/** Agrupa el historial (ya ordenado de más reciente a más antiguo) por mes. */
export function groupHabitHistory(
  history: readonly HabitEntry[],
): HabitHistoryGroup[] {
  const groups = new Map<string, HabitEntry[]>();
  for (const entry of history) {
    const monthKey = entry.date.slice(0, 7);
    const group = groups.get(monthKey);
    if (group) group.push(entry);
    else groups.set(monthKey, [entry]);
  }
  return Array.from(groups, ([monthKey, entries]) => ({
    monthKey,
    label: formatMonthYearFromKey(`${monthKey}-01`),
    entries,
  }));
}
