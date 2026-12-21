import { describe, expect, it } from 'vitest';
import { getHabitStreak, getStreakEndKey, getStreakOverview } from './habitStreak';
import type { Habit, HabitEntry, HabitEntryStatus } from './types';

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

function entry(
  habit: Habit,
  date: string,
  status: HabitEntryStatus = 'completed',
): HabitEntry {
  return {
    id: `${habit.id}:${date}`,
    profileId: habit.profileId,
    habitId: habit.id,
    date,
    status,
    count: status === 'completed' ? 1 : 0,
    note: null,
    createdAt: isoAt(date),
    updatedAt: isoAt(date),
  };
}

describe('rachas de hábitos', () => {
  it('calcula la racha actual con perdón para hoy pendiente y conserva el récord', () => {
    const habit = makeHabit();
    const entries = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((date) =>
      entry(habit, date),
    );

    // Hoy (21) aún está pendiente: no rompe la racha de 4 días.
    expect(getHabitStreak(habit, entries, '2026-12-21')).toEqual({
      habitId: 'h1',
      current: 4,
      best: 4,
      totalCompleted: 4,
    });

    // Al completar hoy la racha sube a 5.
    const withToday = [...entries, entry(habit, '2026-12-21')];
    expect(getHabitStreak(habit, withToday, '2026-12-21')).toEqual({
      habitId: 'h1',
      current: 5,
      best: 5,
      totalCompleted: 5,
    });

    // Un hueco reinicia la racha actual, pero el récord histórico permanece.
    const withGap = [
      entry(habit, '2026-12-10'),
      entry(habit, '2026-12-11'),
      entry(habit, '2026-12-12'),
      entry(habit, '2026-12-18'),
      entry(habit, '2026-12-19'),
    ];
    expect(getHabitStreak(habit, withGap, '2026-12-21')).toEqual({
      habitId: 'h1',
      current: 0,
      best: 3,
      totalCompleted: 5,
    });

    // Si ayer faltó y hoy sigue pendiente, la racha actual es 0.
    expect(
      getHabitStreak(habit, [entry(habit, '2026-12-19')], '2026-12-21'),
    ).toMatchObject({ current: 0, best: 1 });
  });

  it('ignora los días no programados en los hábitos de días concretos', () => {
    // Lunes, miércoles y viernes (21 dic 2026 es lunes).
    const habit = makeHabit({ frequency: { type: 'weekdays', days: [1, 3, 5] } });
    const entries = ['2026-12-14', '2026-12-16', '2026-12-18'].map((date) =>
      entry(habit, date),
    );

    // El fin de semana no rompe ni suma; hoy lunes pendiente se perdona.
    expect(getHabitStreak(habit, entries, '2026-12-21')).toMatchObject({
      current: 3,
      best: 3,
    });

    // Si falta un día programado (miércoles 16), la racha se corta.
    const missingWednesday = [
      entry(habit, '2026-12-14'),
      entry(habit, '2026-12-18'),
    ];
    expect(getHabitStreak(habit, missingWednesday, '2026-12-21')).toMatchObject({
      current: 1,
      best: 1,
    });
  });

  it('rompe la racha con una recaída y conserva el récord anterior', () => {
    const habit = makeHabit({
      id: 'q1',
      kind: 'quit',
      icon: 'smoke',
      tone: 'rose',
      frequency: { type: 'daily' },
      target: null,
    });
    const entries = [
      entry(habit, '2026-12-17'),
      entry(habit, '2026-12-18'),
      entry(habit, '2026-12-19'),
      entry(habit, '2026-12-20'),
      entry(habit, '2026-12-21', 'relapse'),
    ];

    expect(getHabitStreak(habit, entries, '2026-12-21')).toEqual({
      habitId: 'q1',
      current: 0,
      best: 4,
      totalCompleted: 4,
    });

    // Un día limpio después de la recaída empieza una racha nueva de 1.
    const recovered = [
      entry(habit, '2026-12-18'),
      entry(habit, '2026-12-19'),
      entry(habit, '2026-12-20', 'relapse'),
      entry(habit, '2026-12-21'),
    ];
    expect(getHabitStreak(habit, recovered, '2026-12-21')).toEqual({
      habitId: 'q1',
      current: 1,
      best: 2,
      totalCompleted: 3,
    });
  });

  it('congela la racha de un hábito archivado en la fecha en que se archivó', () => {
    const habit = makeHabit({
      status: 'archived',
      archivedAt: isoAt('2026-12-19'),
    });
    const entries = [
      entry(habit, '2026-12-17'),
      entry(habit, '2026-12-18'),
      entry(habit, '2026-12-19'),
      entry(habit, '2026-12-20'),
    ];

    expect(getStreakEndKey(habit, '2026-12-21')).toBe('2026-12-19');
    expect(getHabitStreak(habit, entries, '2026-12-21')).toEqual({
      habitId: 'h1',
      current: 3,
      best: 3,
      totalCompleted: 3,
    });
  });

  it('resume la mejor racha activa y el mejor récord entre todos los hábitos', () => {
    const activeA = makeHabit({ id: 'a', name: 'Leer' });
    const activeB = makeHabit({ id: 'b', name: 'Correr' });
    const archivedC = makeHabit({
      id: 'c',
      name: 'Meditar',
      status: 'archived',
      archivedAt: isoAt('2026-12-20'),
    });
    const entries = [
      entry(activeA, '2026-12-17'),
      entry(activeA, '2026-12-18'),
      entry(activeA, '2026-12-19'),
      entry(activeA, '2026-12-20'),
      entry(activeB, '2026-12-19'),
      entry(activeB, '2026-12-20'),
      entry(activeB, '2026-12-21'),
      entry(archivedC, '2026-12-16'),
      entry(archivedC, '2026-12-17'),
      entry(archivedC, '2026-12-18'),
      entry(archivedC, '2026-12-19'),
      entry(archivedC, '2026-12-20'),
    ];

    const overview = getStreakOverview([activeA, activeB, archivedC], entries, '2026-12-21');

    expect(overview.bestCurrent).toEqual({ days: 4, habit: activeA });
    expect(overview.bestRecord).toEqual({ days: 5, habit: archivedC });
    expect(overview.byHabit.get('a')).toMatchObject({ current: 4, best: 4 });
    expect(overview.byHabit.get('c')).toMatchObject({ current: 5, best: 5 });
  });
});
