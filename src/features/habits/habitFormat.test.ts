import { describe, expect, it } from 'vitest';
import {
  formatTargetQuantity,
  getFrequencyLabel,
  getHabitScheduleSummary,
  getScheduledHabits,
  getTodayStatus,
  getWeeklyProgress,
  isHabitScheduledOn,
} from './habitFormat';
import type { Habit, HabitEntry } from './types';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h-1',
    profileId: 'p-1',
    name: 'Beber agua',
    nameKey: 'beber agua',
    kind: 'build',
    icon: 'water',
    tone: 'blue',
    frequency: { type: 'daily' },
    target: { quantity: 8, unit: 'vasos' },
    status: 'active',
    archivedAt: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeEntry(overrides: Partial<HabitEntry> = {}): HabitEntry {
  return {
    id: 'h-1:2026-12-14',
    profileId: 'p-1',
    habitId: 'h-1',
    date: '2026-12-14',
    status: 'completed',
    count: 8,
    note: null,
    createdAt: '2026-12-14T08:00:00.000Z',
    updatedAt: '2026-12-14T08:00:00.000Z',
    ...overrides,
  };
}

describe('formato y programación de hábitos', () => {
  it('programa los hábitos según su tipo y frecuencia', () => {
    const daily = makeHabit();
    const weekdays = makeHabit({
      id: 'h-2',
      frequency: { type: 'weekdays', days: [1, 3, 5] },
    });
    const weekly = makeHabit({ id: 'h-3', frequency: { type: 'weekly', timesPerWeek: 3 } });
    const quit = makeHabit({ id: 'h-4', kind: 'quit', target: null });
    const archived = makeHabit({ id: 'h-5', status: 'archived' });

    // 2026-12-21 es lunes; 2026-12-20 es domingo.
    expect(isHabitScheduledOn(daily, '2026-12-20')).toBe(true);
    expect(isHabitScheduledOn(weekdays, '2026-12-21')).toBe(true);
    expect(isHabitScheduledOn(weekdays, '2026-12-20')).toBe(false);
    expect(isHabitScheduledOn(weekly, '2026-12-20')).toBe(true);
    expect(isHabitScheduledOn(quit, '2026-12-20')).toBe(true);

    const scheduled = getScheduledHabits([daily, weekdays, weekly, quit, archived], '2026-12-20');
    expect(scheduled.map((habit) => habit.id)).toEqual(['h-1', 'h-3', 'h-4']);
  });

  it('genera etiquetas legibles de frecuencia y objetivo', () => {
    expect(getFrequencyLabel({ type: 'daily' })).toBe('Todos los días');
    expect(getFrequencyLabel({ type: 'weekdays', days: [1, 3, 5] })).toBe('Lun, mié y vie');
    expect(getFrequencyLabel({ type: 'weekdays', days: [1, 2, 3, 4, 5, 6, 7] })).toBe(
      'Todos los días',
    );
    expect(getFrequencyLabel({ type: 'weekdays', days: [6] })).toBe('Sáb');
    expect(getFrequencyLabel({ type: 'weekly', timesPerWeek: 1 })).toBe('1 vez por semana');
    expect(getFrequencyLabel({ type: 'weekly', timesPerWeek: 3 })).toBe('3 veces por semana');

    expect(formatTargetQuantity({ quantity: 1, unit: 'vez' })).toBe('1 vez');
    expect(formatTargetQuantity({ quantity: 3, unit: 'vez' })).toBe('3 veces');
    expect(formatTargetQuantity({ quantity: 8, unit: 'vasos' })).toBe('8 vasos');

    expect(getHabitScheduleSummary(makeHabit())).toBe('Todos los días · 8 vasos');
    expect(getHabitScheduleSummary(makeHabit({ kind: 'quit', target: null }))).toBe(
      'Todos los días · sin recaídas',
    );
  });

  it('calcula el progreso semanal de lunes a domingo', () => {
    const habit = makeHabit({ frequency: { type: 'weekly', timesPerWeek: 3 } });
    const entries: HabitEntry[] = [
      makeEntry({ id: 'h-1:2026-12-13', date: '2026-12-13' }), // domingo anterior
      makeEntry({ id: 'h-1:2026-12-14', date: '2026-12-14' }), // lunes
      makeEntry({ id: 'h-1:2026-12-16', date: '2026-12-16' }), // miércoles
      makeEntry({ id: 'h-1:2026-12-17', date: '2026-12-17', status: 'relapse', count: 0 }),
      makeEntry({ id: 'h-2:2026-12-15', date: '2026-12-15', habitId: 'h-2' }),
    ];

    expect(getWeeklyProgress(habit, entries, '2026-12-20')).toEqual({
      completed: 2,
      target: 3,
      met: false,
    });

    const withSunday = [
      ...entries,
      makeEntry({ id: 'h-1:2026-12-20', date: '2026-12-20' }),
    ];
    expect(getWeeklyProgress(habit, withSunday, '2026-12-20')).toEqual({
      completed: 3,
      target: 3,
      met: true,
    });

    expect(getWeeklyProgress(makeHabit(), entries, '2026-12-20')).toBeNull();
  });

  it('resuelve el estado de hoy de cada hábito', () => {
    const habit = makeHabit();
    const weekdays = makeHabit({ id: 'h-2', frequency: { type: 'weekdays', days: [1] } });

    expect(getTodayStatus(habit, [], '2026-12-20')).toBe('pending');
    expect(getTodayStatus(habit, [makeEntry({ date: '2026-12-20' })], '2026-12-20')).toBe(
      'done',
    );
    expect(
      getTodayStatus(
        habit,
        [makeEntry({ date: '2026-12-20', status: 'relapse', count: 0 })],
        '2026-12-20',
      ),
    ).toBe('relapse');
    expect(getTodayStatus(weekdays, [], '2026-12-20')).toBe('off');
  });
});
