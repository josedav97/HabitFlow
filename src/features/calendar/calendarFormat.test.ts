import { describe, expect, it } from 'vitest';
import {
  getCalendarDayHabits,
  getCalendarDayLabel,
  getCalendarDaySummary,
  getCalendarIntensity,
  getHabitHistory,
  getHabitHistoryStats,
  getYearMonthLabels,
  getYearWeeks,
  groupHabitHistory,
  wasHabitActiveOn,
} from './calendarFormat';
import type { Habit, HabitEntry } from '@/features/habits/types';

// Lunes 21 de diciembre de 2026.
const TODAY_KEY = '2026-12-21';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h-1',
    profileId: 'p-1',
    name: 'Leer',
    nameKey: 'leer',
    kind: 'build',
    icon: 'book',
    tone: 'blue',
    frequency: { type: 'daily' },
    target: { quantity: 20, unit: 'páginas' },
    status: 'active',
    archivedAt: null,
    // 1 de noviembre de 2026 a las 10:00, hora local.
    createdAt: new Date(2026, 10, 1, 10).toISOString(),
    updatedAt: new Date(2026, 10, 1, 10).toISOString(),
    ...overrides,
  };
}

function makeEntry(overrides: Partial<HabitEntry> = {}): HabitEntry {
  return {
    id: 'h-1:2026-12-18',
    profileId: 'p-1',
    habitId: 'h-1',
    date: '2026-12-18',
    status: 'completed',
    count: 20,
    note: null,
    createdAt: new Date(2026, 11, 18, 9).toISOString(),
    updatedAt: new Date(2026, 11, 18, 9).toISOString(),
    ...overrides,
  };
}

describe('lógica del calendario e historial', () => {
  it('delimita la ventana de actividad de hábitos activos y archivados', () => {
    const active = makeHabit();
    expect(wasHabitActiveOn(active, '2026-10-31')).toBe(false);
    expect(wasHabitActiveOn(active, '2026-11-01')).toBe(true);
    expect(wasHabitActiveOn(active, '2026-12-21')).toBe(true);

    const archived = makeHabit({
      status: 'archived',
      archivedAt: new Date(2026, 11, 10, 18).toISOString(),
    });
    expect(wasHabitActiveOn(archived, '2026-12-10')).toBe(true);
    expect(wasHabitActiveOn(archived, '2026-12-11')).toBe(false);
    expect(wasHabitActiveOn(archived, '2026-11-05')).toBe(true);
  });

  it('reúne los hábitos de un día respetando programación, creación y archivo', () => {
    const daily = makeHabit();
    const weekdays = makeHabit({
      id: 'h-2',
      name: 'Correr',
      nameKey: 'correr',
      frequency: { type: 'weekdays', days: [1, 3, 5] },
    });
    const archived = makeHabit({
      id: 'h-3',
      name: 'Meditar',
      nameKey: 'meditar',
      status: 'archived',
      archivedAt: new Date(2026, 11, 10, 18).toISOString(),
    });
    const future = makeHabit({
      id: 'h-4',
      name: 'Futuro',
      nameKey: 'futuro',
      createdAt: new Date(2026, 11, 25, 10).toISOString(),
    });

    const habits = [daily, weekdays, archived, future];

    // Lunes 21: daily y weekdays (lunes); archived ya no; future aún no.
    // El orden estable es por creación y, a igualdad, por nombre.
    expect(
      getCalendarDayHabits(habits, [], '2026-12-21').map((item) => item.habit.id),
    ).toEqual(['h-2', 'h-1']);

    // Martes 22: weekdays no toca; daily sí.
    expect(
      getCalendarDayHabits(habits, [], '2026-12-22').map((item) => item.habit.id),
    ).toEqual(['h-1']);

    // 5 de noviembre (jueves): weekdays no toca; archived todavía estaba activo.
    expect(
      getCalendarDayHabits(habits, [], '2026-11-05').map((item) => item.habit.id),
    ).toEqual(['h-1', 'h-3']);

    // Un registro en un día no programado mantiene visible el hábito.
    const offDayEntry = makeEntry({
      id: 'h-2:2026-12-22',
      habitId: 'h-2',
      date: '2026-12-22',
    });
    expect(
      getCalendarDayHabits(habits, [offDayEntry], '2026-12-22').map((item) => item.habit.id),
    ).toEqual(['h-2', 'h-1']);
  });

  it('resume completados, pendientes, recaídas y días futuros', () => {
    const daily = makeHabit();
    const quit = makeHabit({
      id: 'h-2',
      name: 'Dejar de fumar',
      nameKey: 'dejar de fumar',
      kind: 'quit',
      target: null,
    });
    const habits = [daily, quit];

    // Día 18: Leer hecho, Dejar de fumar pendiente.
    const day18 = getCalendarDaySummary(
      habits,
      [makeEntry({ date: '2026-12-18' })],
      '2026-12-18',
      TODAY_KEY,
    );
    expect(day18).toMatchObject({
      total: 2,
      completed: 1,
      relapses: 0,
      pending: 1,
      isFuture: false,
    });
    expect(day18.ratio).toBe(0.5);

    // Día 19: recaída de Dejar de fumar y Leer pendiente.
    const day19 = getCalendarDaySummary(
      habits,
      [
        makeEntry({
          id: 'h-2:2026-12-19',
          habitId: 'h-2',
          date: '2026-12-19',
          status: 'relapse',
          count: 0,
          note: 'Cena con amigos',
        }),
      ],
      '2026-12-19',
      TODAY_KEY,
    );
    expect(day19).toMatchObject({
      total: 2,
      completed: 0,
      relapses: 1,
      pending: 1,
    });

    // Día futuro: solo programados, sin pendientes.
    const future = getCalendarDaySummary(habits, [], '2026-12-25', TODAY_KEY);
    expect(future).toMatchObject({
      total: 2,
      completed: 0,
      relapses: 0,
      pending: 0,
      isFuture: true,
      ratio: 0,
    });

    expect(getCalendarIntensity(day18)).toBe(2);
    expect(getCalendarIntensity(future)).toBe(0);
  });

  it('asigna intensidad 0–4 según la proporción completada', () => {
    const base = {
      dateKey: '2026-12-21',
      relapses: 0,
      pending: 0,
      isFuture: false,
    };
    expect(getCalendarIntensity({ ...base, total: 0, completed: 0, ratio: 0 })).toBe(0);
    expect(getCalendarIntensity({ ...base, total: 4, completed: 0, ratio: 0 })).toBe(0);
    expect(getCalendarIntensity({ ...base, total: 4, completed: 1, ratio: 0.25 })).toBe(1);
    expect(getCalendarIntensity({ ...base, total: 3, completed: 1, ratio: 1 / 3 })).toBe(2);
    expect(getCalendarIntensity({ ...base, total: 3, completed: 2, ratio: 2 / 3 })).toBe(3);
    expect(getCalendarIntensity({ ...base, total: 3, completed: 3, ratio: 1 })).toBe(4);
  });

  it('genera etiquetas accesibles para cada día', () => {
    const summary = {
      dateKey: '2026-12-19',
      total: 2,
      completed: 0,
      relapses: 1,
      pending: 1,
      isFuture: false,
      ratio: 0,
    };
    expect(getCalendarDayLabel(summary, 'Sábado, 19 de diciembre de 2026')).toBe(
      'Sábado, 19 de diciembre de 2026: 0 de 2 hábitos completados, 1 recaída',
    );
    expect(
      getCalendarDayLabel(
        { ...summary, total: 0, relapses: 0, pending: 0 },
        'Martes, 22 de diciembre de 2026',
      ),
    ).toBe('Martes, 22 de diciembre de 2026: sin hábitos programados');
    expect(
      getCalendarDayLabel(
        { ...summary, total: 1, completed: 1, relapses: 0, pending: 0, ratio: 1 },
        'Lunes, 21 de diciembre de 2026',
      ),
    ).toBe('Lunes, 21 de diciembre de 2026: 1 de 1 hábito completado');
    expect(
      getCalendarDayLabel(
        { ...summary, total: 2, relapses: 0, pending: 0, isFuture: true },
        'Viernes, 25 de diciembre de 2026',
      ),
    ).toBe('Viernes, 25 de diciembre de 2026: 2 hábitos programados');
  });

  it('ordena y agrupa el historial individual de un hábito', () => {
    const entries: HabitEntry[] = [
      makeEntry({ id: 'h-1:2026-11-05', date: '2026-11-05' }),
      makeEntry({ id: 'h-1:2026-12-18', date: '2026-12-18' }),
      makeEntry({
        id: 'h-1:2026-12-20',
        date: '2026-12-20',
        status: 'relapse',
        count: 0,
        note: 'Sin tiempo',
      }),
      makeEntry({ id: 'h-2:2026-12-19', habitId: 'h-2', date: '2026-12-19' }),
    ];

    const history = getHabitHistory(entries, 'h-1');
    expect(history.map((entry) => entry.date)).toEqual([
      '2026-12-20',
      '2026-12-18',
      '2026-11-05',
    ]);
    expect(getHabitHistoryStats(history)).toEqual({ completed: 2, relapses: 1 });

    const groups = groupHabitHistory(history);
    expect(groups.map((group) => group.label)).toEqual(['Diciembre 2026', 'Noviembre 2026']);
    expect(groups[0].entries.map((entry) => entry.date)).toEqual([
      '2026-12-20',
      '2026-12-18',
    ]);
    expect(groups[1].entries).toHaveLength(1);
  });

  it('construye las semanas del año de lunes a domingo y sus etiquetas de mes', () => {
    // 2026 empieza en jueves: la primera semana incluye días de 2025.
    const weeks2026 = getYearWeeks(2026);
    expect(weeks2026).toHaveLength(53);
    expect(weeks2026.every((week) => week.length === 7)).toBe(true);
    expect(weeks2026[0][0]).toEqual({ dateKey: '2025-12-29', inYear: false });
    expect(weeks2026[0][3]).toEqual({ dateKey: '2026-01-01', inYear: true });
    expect(weeks2026[52][6]).toEqual({ dateKey: '2027-01-03', inYear: false });
    expect(
      weeks2026.flat().filter((day) => day.inYear),
    ).toHaveLength(365);

    const labels = getYearMonthLabels(2026, weeks2026);
    expect(labels).toHaveLength(12);
    expect(labels[0]).toEqual({ month: 0, label: 'ene', weekIndex: 0 });
    expect(labels[11]).toEqual({ month: 11, label: 'dic', weekIndex: 48 });
  });
});
