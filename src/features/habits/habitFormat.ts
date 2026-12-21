import { getIsoWeekday, getWeekDateKeys } from '@/core/utils/date';
import {
  WEEKDAYS,
  type Habit,
  type HabitEntry,
  type HabitFrequency,
  type HabitKind,
  type HabitTarget,
} from './types';

export type HabitTodayStatus = 'done' | 'relapse' | 'pending' | 'off';

/** Un hábito positivo con días concretos solo se programa en esos días. */
export function isHabitScheduledOn(habit: Habit, dateKey: string): boolean {
  if (habit.kind === 'quit') return true;
  if (habit.frequency.type === 'weekdays') {
    return habit.frequency.days.includes(getIsoWeekday(dateKey));
  }
  return true;
}

/** Hábitos activos que tocan en una fecha, en orden estable. */
export function getScheduledHabits(habits: readonly Habit[], dateKey: string): Habit[] {
  return habits.filter(
    (habit) => habit.status === 'active' && isHabitScheduledOn(habit, dateKey),
  );
}

export function formatTargetQuantity(target: HabitTarget): string {
  const unit = target.unit === 'vez' && target.quantity !== 1 ? 'veces' : target.unit;
  return `${target.quantity} ${unit}`;
}

function formatWeekdayList(days: readonly number[]): string {
  const labels = WEEKDAYS.filter((weekday) => days.includes(weekday.value)).map(
    (weekday) => weekday.abbr,
  );
  if (labels.length === 0) return 'Sin días';
  const list =
    labels.length === 1
      ? labels[0]
      : `${labels.slice(0, -1).join(', ')} y ${labels[labels.length - 1]}`;
  return list.charAt(0).toUpperCase() + list.slice(1);
}

export function getFrequencyLabel(frequency: HabitFrequency): string {
  if (frequency.type === 'daily') return 'Todos los días';
  if (frequency.type === 'weekly') {
    return `${frequency.timesPerWeek} ${frequency.timesPerWeek === 1 ? 'vez' : 'veces'} por semana`;
  }
  if (frequency.days.length === 7) return 'Todos los días';
  return formatWeekdayList(frequency.days);
}

/** Resumen legible de la programación y el objetivo de un hábito. */
export function getHabitScheduleSummary(habit: Habit): string {
  if (habit.kind === 'quit') return 'Todos los días · sin recaídas';
  const target = habit.target ?? { quantity: 1, unit: 'vez' };
  return `${getFrequencyLabel(habit.frequency)} · ${formatTargetQuantity(target)}`;
}

export function getKindLabel(kind: HabitKind): string {
  return kind === 'build' ? 'Hábito positivo' : 'Hábito a abandonar';
}

export function getTodayStatus(
  habit: Habit,
  entries: readonly HabitEntry[],
  dateKey: string,
): HabitTodayStatus {
  if (!isHabitScheduledOn(habit, dateKey)) return 'off';
  const entry = entries.find(
    (item) => item.habitId === habit.id && item.date === dateKey,
  );
  if (entry?.status === 'relapse') return 'relapse';
  if (entry?.status === 'completed') return 'done';
  return 'pending';
}

export interface WeeklyProgress {
  completed: number;
  target: number;
  met: boolean;
}

/** Progreso de la semana actual (lunes a domingo) para hábitos «veces por semana». */
export function getWeeklyProgress(
  habit: Habit,
  entries: readonly HabitEntry[],
  dateKey: string,
): WeeklyProgress | null {
  if (habit.kind === 'quit' || habit.frequency.type !== 'weekly') return null;
  const weekKeys = new Set(getWeekDateKeys(dateKey));
  const completed = entries.filter(
    (entry) =>
      entry.habitId === habit.id &&
      entry.status === 'completed' &&
      weekKeys.has(entry.date),
  ).length;
  const target = habit.frequency.timesPerWeek;
  return { completed, target, met: completed >= target };
}
