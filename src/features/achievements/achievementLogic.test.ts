import { describe, expect, it } from 'vitest';
import type { Habit, HabitEntry } from '@/features/habits/types';
import {
  achievementId,
  achievementKey,
  findMissingAchievements,
  getUnlockedThresholds,
  isStoredAchievement,
} from './achievementLogic';
import {
  getMotivationalMessage,
  getRelapseDialogMessage,
  getRelapseSupportMessage,
} from './motivation';
import type { Achievement } from './types';

function isoAt(dateKey: string, hour = 10): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour).toISOString();
}

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    profileId: 'p1',
    name: 'Leer',
    nameKey: 'leer',
    kind: 'build',
    icon: 'book',
    tone: 'blue',
    frequency: { type: 'daily' },
    target: { quantity: 20, unit: 'páginas' },
    status: 'active',
    archivedAt: null,
    createdAt: isoAt('2026-12-01'),
    updatedAt: isoAt('2026-12-01'),
    ...overrides,
  };
}

function completed(habit: Habit, date: string): HabitEntry {
  return {
    id: `${habit.id}:${date}`,
    profileId: habit.profileId,
    habitId: habit.id,
    date,
    status: 'completed',
    count: 1,
    note: null,
    createdAt: isoAt(date),
    updatedAt: isoAt(date),
  };
}

function streakEntries(habit: Habit, lastDate: string, days: number): HabitEntry[] {
  const [year, month, day] = lastDate.split('-').map(Number);
  const end = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setDate(end.getDate() - (days - 1 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return completed(habit, key);
  });
}

describe('lógica de logros por racha', () => {
  it('desbloquea los umbrales alcanzados en orden', () => {
    expect(getUnlockedThresholds(0)).toEqual([]);
    expect(getUnlockedThresholds(2)).toEqual([]);
    expect(getUnlockedThresholds(3)).toEqual([3]);
    expect(getUnlockedThresholds(8)).toEqual([3, 7]);
    expect(getUnlockedThresholds(365)).toEqual([3, 7, 14, 30, 60, 90, 180, 365]);
    expect(getUnlockedThresholds(500)).toEqual([3, 7, 14, 30, 60, 90, 180, 365]);
  });

  it('genera identificadores deterministas y valida logros guardados', () => {
    expect(achievementKey(7)).toBe('streak:7');
    expect(achievementId('p1', 'h1', 7)).toBe('p1:h1:streak:7');

    const valid: Achievement = {
      id: 'p1:h1:streak:3',
      profileId: 'p1',
      habitId: 'h1',
      key: 'streak:3',
      thresholdDays: 3,
      unlockedAt: isoAt('2026-12-21'),
    };
    expect(isStoredAchievement(valid)).toBe(true);
    expect(isStoredAchievement({ ...valid, key: 'streak:5' })).toBe(false);
    expect(isStoredAchievement({ ...valid, thresholdDays: 5 })).toBe(false);
    expect(isStoredAchievement({ id: 'a-a', profileId: 'p1', key: 'streak-3' })).toBe(false);
    expect(isStoredAchievement(null)).toBe(false);
  });

  it('encuentra los logros que faltan sin duplicar los ya conseguidos', () => {
    const leer = makeHabit({ id: 'leer', name: 'Leer' });
    const correr = makeHabit({ id: 'correr', name: 'Correr', icon: 'run' });
    const entries = [
      ...streakEntries(leer, '2026-12-21', 8),
      ...streakEntries(correr, '2026-12-21', 3),
    ];
    const existing: Achievement[] = [
      {
        id: achievementId('p1', leer.id, 3),
        profileId: 'p1',
        habitId: leer.id,
        key: 'streak:3',
        thresholdDays: 3,
        unlockedAt: isoAt('2026-12-16'),
      },
    ];

    const missing = findMissingAchievements({
      profileId: 'p1',
      habits: [leer, correr],
      entries,
      existing,
      todayKey: '2026-12-21',
      unlockedAt: isoAt('2026-12-21', 12),
    });

    expect(
      missing.map((achievement) => [achievement.habitId, achievement.thresholdDays, achievement.key]),
    ).toEqual([
      ['leer', 7, 'streak:7'],
      ['correr', 3, 'streak:3'],
    ]);
    expect(missing.every((achievement) => achievement.profileId === 'p1')).toBe(true);
    expect(missing.every((achievement) => achievement.unlockedAt === isoAt('2026-12-21', 12))).toBe(
      true,
    );

    // Una segunda evaluación con los logros ya guardados no devuelve nada.
    expect(
      findMissingAchievements({
        profileId: 'p1',
        habits: [leer, correr],
        entries,
        existing: [...existing, ...missing],
        todayKey: '2026-12-21',
        unlockedAt: isoAt('2026-12-21', 13),
      }),
    ).toEqual([]);
  });

  it('los logros de un perfil no se mezclan con los de otro', () => {
    const habit = makeHabit({ profileId: 'p2' });
    const missing = findMissingAchievements({
      profileId: 'p2',
      habits: [habit],
      entries: streakEntries(habit, '2026-12-21', 3),
      existing: [],
      todayKey: '2026-12-21',
      unlockedAt: isoAt('2026-12-21'),
    });

    expect(missing).toHaveLength(1);
    expect(missing[0].profileId).toBe('p2');
    expect(missing[0].id).toBe(achievementId('p2', habit.id, 3));
  });
});

describe('mensajes motivacionales y de recaída', () => {
  it('adapta el mensaje comprensivo según la racha previa', () => {
    expect(getRelapseSupportMessage(0)).toContain('Un tropiezo no borra tu camino');
    expect(getRelapseSupportMessage(5)).toContain('5 días seguidos');
    expect(getRelapseDialogMessage(0)).toBeNull();
    expect(getRelapseDialogMessage(1)).toContain('1 día de racha');
    expect(getRelapseDialogMessage(4)).toContain('4 días de racha');
  });

  it('elige un mensaje motivacional según el estado real del perfil', () => {
    const base = {
      activeHabits: 1,
      currentStreak: 0,
      bestStreak: 0,
      unlockedBadges: 0,
      hasRelapses: false,
    };

    expect(getMotivationalMessage({ ...base, activeHabits: 0 })).toContain(
      'Crea tu primer hábito',
    );
    expect(getMotivationalMessage({ ...base, currentStreak: 30, bestStreak: 30 })).toContain(
      '30 días seguidos',
    );
    expect(getMotivationalMessage({ ...base, currentStreak: 7, bestStreak: 7 })).toContain(
      '7 días seguidos',
    );
    expect(getMotivationalMessage({ ...base, currentStreak: 1, bestStreak: 1 })).toContain(
      '1 día seguido',
    );
    expect(
      getMotivationalMessage({
        ...base,
        currentStreak: 0,
        bestStreak: 5,
        hasRelapses: true,
      }),
    ).toContain('Los tropiezos no borran lo que has construido');
    expect(getMotivationalMessage({ ...base, bestStreak: 4 })).toContain('tu récord es de 4 días');
    expect(getMotivationalMessage(base)).toContain('Cada gran cambio empieza con un solo día');
  });
});
