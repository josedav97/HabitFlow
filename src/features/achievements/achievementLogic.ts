import { getHabitStreak } from '@/features/habits/habitStreak';
import type { Habit, HabitEntry } from '@/features/habits/types';
import {
  isStreakThreshold,
  STREAK_THRESHOLDS,
  type Achievement,
  type StreakThreshold,
} from './types';

export function achievementKey(days: StreakThreshold): string {
  return `streak:${days}`;
}

export function achievementId(
  profileId: string,
  habitId: string,
  days: StreakThreshold,
): string {
  return `${profileId}:${habitId}:${achievementKey(days)}`;
}

/** Comprueba que un registro de IndexedDB tiene la forma de un logro actual. */
export function isStoredAchievement(value: unknown): value is Achievement {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.profileId === 'string' &&
    typeof record.habitId === 'string' &&
    typeof record.key === 'string' &&
    isStreakThreshold(record.thresholdDays) &&
    record.key === achievementKey(record.thresholdDays) &&
    typeof record.unlockedAt === 'string'
  );
}

/** Umbrales alcanzados por una racha concreta. */
export function getUnlockedThresholds(bestStreak: number): StreakThreshold[] {
  return STREAK_THRESHOLDS.filter((days) => bestStreak >= days);
}

export interface FindMissingAchievementsParams {
  profileId: string;
  habits: readonly Habit[];
  entries: readonly HabitEntry[];
  existing: readonly Achievement[];
  todayKey: string;
  unlockedAt: string;
}

/**
 * Devuelve los logros que ya merece el perfil según sus rachas y que aún no
 * estaban guardados. Se evalúa el récord histórico de cada hábito: si alguna
 * vez llegó al umbral, la insignia queda conseguida.
 */
export function findMissingAchievements({
  profileId,
  habits,
  entries,
  existing,
  todayKey,
  unlockedAt,
}: FindMissingAchievementsParams): Achievement[] {
  const existingIds = new Set(existing.map((achievement) => achievement.id));
  const missing: Achievement[] = [];

  for (const habit of habits) {
    const streak = getHabitStreak(habit, entries, todayKey);
    for (const days of getUnlockedThresholds(streak.best)) {
      const id = achievementId(profileId, habit.id, days);
      if (existingIds.has(id)) continue;
      missing.push({
        id,
        profileId,
        habitId: habit.id,
        key: achievementKey(days),
        thresholdDays: days,
        unlockedAt,
      });
      existingIds.add(id);
    }
  }

  return missing;
}
