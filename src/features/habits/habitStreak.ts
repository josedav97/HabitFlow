import { addDaysToKey, toDateKey } from '@/core/utils/date';
import { isHabitScheduledOn } from './habitFormat';
import type { Habit, HabitEntry, HabitEntryStatus } from './types';

export interface HabitStreak {
  habitId: string;
  /** Días seguidos cumpliendo el hábito hasta hoy (o hasta su archivo). */
  current: number;
  /** Mejor racha histórica del hábito (récord personal). */
  best: number;
  totalCompleted: number;
}

function localDateKeyFromTimestamp(timestamp: string): string | null {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return toDateKey(date);
}

/** Último día que cuenta para la racha: hoy o el día en que se archivó. */
export function getStreakEndKey(habit: Habit, todayKey: string): string {
  if (habit.status === 'archived' && habit.archivedAt) {
    const archivedKey = localDateKeyFromTimestamp(habit.archivedAt);
    if (archivedKey && archivedKey < todayKey) return archivedKey;
  }
  return todayKey;
}

/**
 * Calcula la racha actual y el récord personal de un hábito.
 *
 * - Solo cuentan los días programados según su frecuencia (en «días concretos»
 *   los días libres no rompen ni suman racha).
 * - Un día sin registro o con recaída rompe la racha.
 * - Si hoy todavía está pendiente no se rompe la racha: aún queda día para
 *   completarlo.
 */
export function getHabitStreak(
  habit: Habit,
  entries: readonly HabitEntry[],
  todayKey: string,
): HabitStreak {
  const endKey = getStreakEndKey(habit, todayKey);
  const statusByDate = new Map<string, HabitEntryStatus>();
  let earliestEntryKey: string | null = null;
  let totalCompleted = 0;

  for (const entry of entries) {
    if (entry.habitId !== habit.id || entry.date > endKey) continue;
    statusByDate.set(entry.date, entry.status);
    if (!earliestEntryKey || entry.date < earliestEntryKey) {
      earliestEntryKey = entry.date;
    }
    if (entry.status === 'completed') totalCompleted += 1;
  }

  const createdKey = localDateKeyFromTimestamp(habit.createdAt);
  let startKey = earliestEntryKey ?? createdKey ?? endKey;
  if (createdKey && createdKey < startKey) startKey = createdKey;
  if (startKey > endKey) {
    return { habitId: habit.id, current: 0, best: 0, totalCompleted: 0 };
  }

  // Mejor racha histórica: recorrido de más antigua a más reciente.
  let best = 0;
  let run = 0;
  let cursor = startKey;
  while (cursor <= endKey) {
    if (isHabitScheduledOn(habit, cursor)) {
      if (statusByDate.get(cursor) === 'completed') {
        run += 1;
        if (run > best) best = run;
      } else {
        run = 0;
      }
    }
    cursor = addDaysToKey(cursor, 1);
  }

  // Racha actual: recorrido hacia atrás con perdón para el día de hoy pendiente.
  let current = 0;
  cursor = endKey;
  while (cursor >= startKey) {
    if (!isHabitScheduledOn(habit, cursor)) {
      cursor = addDaysToKey(cursor, -1);
      continue;
    }
    const status = statusByDate.get(cursor);
    if (status === 'completed') {
      current += 1;
      cursor = addDaysToKey(cursor, -1);
      continue;
    }
    if (cursor === todayKey && endKey === todayKey && !status) {
      cursor = addDaysToKey(cursor, -1);
      continue;
    }
    break;
  }

  return { habitId: habit.id, current, best, totalCompleted };
}

export interface OverallStreak {
  days: number;
  habit: Habit | null;
}

export interface StreakOverview {
  /** Mejor racha activa entre los hábitos activos. */
  bestCurrent: OverallStreak;
  /** Récord personal: mejor racha histórica entre todos los hábitos. */
  bestRecord: OverallStreak;
  byHabit: Map<string, HabitStreak>;
}

export function getStreakOverview(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  todayKey: string,
): StreakOverview {
  const byHabit = new Map<string, HabitStreak>();
  let bestCurrent: OverallStreak = { days: 0, habit: null };
  let bestRecord: OverallStreak = { days: 0, habit: null };

  for (const habit of habits) {
    const streak = getHabitStreak(habit, entries, todayKey);
    byHabit.set(habit.id, streak);
    if (habit.status === 'active' && streak.current > bestCurrent.days) {
      bestCurrent = { days: streak.current, habit };
    }
    if (streak.best > bestRecord.days) {
      bestRecord = { days: streak.best, habit };
    }
  }

  return { bestCurrent, bestRecord, byHabit };
}
