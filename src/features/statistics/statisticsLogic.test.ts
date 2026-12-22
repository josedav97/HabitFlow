import { describe, expect, it } from 'vitest';
import type { Habit, HabitEntry, HabitEntryStatus } from '@/features/habits/types';
import {
  canGoToNextPeriod,
  formatCompletedDelta,
  formatRateDelta,
  formatRatePercent,
  getComparisonLabel,
  getCurrentPeriod,
  getEvolutionSeries,
  getHabitPeriodStats,
  getPeriodForDate,
  getPeriodStatistics,
  isCurrentPeriod,
  shiftPeriod,
} from './statisticsLogic';

function isoAt(dateKey: string, hour = 10): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour).toISOString();
}

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h-leer',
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
    createdAt: isoAt('2026-11-01'),
    updatedAt: isoAt('2026-11-01'),
    ...overrides,
  };
}

function makeEntry(
  habitId: string,
  date: string,
  status: HabitEntryStatus = 'completed',
): HabitEntry {
  return {
    id: `${habitId}:${date}`,
    profileId: 'p-1',
    habitId,
    date,
    status,
    count: status === 'completed' ? 1 : 0,
    note: null,
    createdAt: isoAt(date),
    updatedAt: isoAt(date),
  };
}

function entriesFor(habitId: string, dates: string[], status: HabitEntryStatus = 'completed') {
  return dates.map((date) => makeEntry(habitId, date, status));
}

// Jueves 24 de diciembre de 2026. Semana del 21 al 27.
const TODAY_KEY = '2026-12-24';

describe('periodos de estadísticas', () => {
  it('calcula periodos semanales y mensuales con etiquetas legibles', () => {
    const week = getPeriodForDate('week', TODAY_KEY);
    expect(week).toEqual({
      type: 'week',
      startKey: '2026-12-21',
      endKey: '2026-12-27',
      label: 'Semana del 21 al 27 de diciembre de 2026',
      chartLabel: '21 dic',
    });

    // Semana que cruza de mes dentro del mismo año.
    const crossMonth = getPeriodForDate('week', '2026-04-01');
    expect(crossMonth.startKey).toBe('2026-03-30');
    expect(crossMonth.endKey).toBe('2026-04-05');
    expect(crossMonth.label).toBe('Semana del 30 de marzo al 5 de abril de 2026');

    // Semana que cruza de año.
    const crossYear = getPeriodForDate('week', '2026-12-31');
    expect(crossYear.startKey).toBe('2026-12-28');
    expect(crossYear.endKey).toBe('2027-01-03');
    expect(crossYear.label).toBe(
      'Semana del 28 de diciembre de 2026 al 3 de enero de 2027',
    );

    const month = getPeriodForDate('month', TODAY_KEY);
    expect(month).toEqual({
      type: 'month',
      startKey: '2026-12-01',
      endKey: '2026-12-31',
      label: 'Diciembre 2026',
      chartLabel: 'dic 2026',
    });

    // Febrero de un año bisiesto.
    const leapFebruary = getPeriodForDate('month', '2028-02-10');
    expect(leapFebruary.startKey).toBe('2028-02-01');
    expect(leapFebruary.endKey).toBe('2028-02-29');
  });

  it('desplaza periodos, detecta el actual y bloquea el futuro', () => {
    const week = getPeriodForDate('week', TODAY_KEY);
    expect(shiftPeriod(week, -1).startKey).toBe('2026-12-14');
    expect(shiftPeriod(week, 1).startKey).toBe('2026-12-28');
    expect(shiftPeriod(week, -1).endKey).toBe('2026-12-20');

    expect(isCurrentPeriod(week, TODAY_KEY)).toBe(true);
    expect(isCurrentPeriod(shiftPeriod(week, -1), TODAY_KEY)).toBe(false);
    expect(canGoToNextPeriod(week, TODAY_KEY)).toBe(false);
    expect(canGoToNextPeriod(shiftPeriod(week, -1), TODAY_KEY)).toBe(true);
    expect(getCurrentPeriod('week', TODAY_KEY).startKey).toBe('2026-12-21');

    const month = getPeriodForDate('month', TODAY_KEY);
    expect(shiftPeriod(month, -1).startKey).toBe('2026-11-01');
    expect(shiftPeriod(month, 1).startKey).toBe('2027-01-01');
    expect(shiftPeriod(month, 1).label).toBe('Enero 2027');
    expect(isCurrentPeriod(month, TODAY_KEY)).toBe(true);
    expect(canGoToNextPeriod(month, TODAY_KEY)).toBe(false);
    expect(canGoToNextPeriod(shiftPeriod(month, -1), TODAY_KEY)).toBe(true);
  });
});

describe('cumplimiento por hábito', () => {
  const period = getPeriodForDate('week', TODAY_KEY);

  it('cuenta los días activos, perdona hoy pendiente y limita al 100 %', () => {
    const leer = makeHabit();
    const entries = [
      ...entriesFor('h-leer', ['2026-12-21', '2026-12-22']),
    ];
    const map = new Map(entries.map((entry) => [entry.date, entry]));

    // Lunes y martes hechos, miércoles faltado, jueves (hoy) pendiente.
    expect(getHabitPeriodStats(leer, map, period, TODAY_KEY)).toEqual({
      habitId: 'h-leer',
      completed: 2,
      relapses: 0,
      expected: 3,
      missed: 1,
      rate: 2 / 3,
    });

    // Si hoy se completa, cuenta como cuarta oportunidad.
    const withToday = [...entries, makeEntry('h-leer', TODAY_KEY)];
    expect(
      getHabitPeriodStats(
        leer,
        new Map(withToday.map((entry) => [entry.date, entry])),
        period,
        TODAY_KEY,
      ),
    ).toMatchObject({ completed: 3, expected: 4, missed: 1, rate: 0.75 });

    // Un hábito creado hoy y aún pendiente no tiene datos.
    const todayHabit = makeHabit({ id: 'h-hoy', createdAt: isoAt(TODAY_KEY) });
    expect(getHabitPeriodStats(todayHabit, new Map(), period, TODAY_KEY)).toEqual({
      habitId: 'h-hoy',
      completed: 0,
      relapses: 0,
      expected: 0,
      missed: 0,
      rate: null,
    });

    // Si se completa hoy, su única oportunidad es hoy.
    const todayEntry = makeEntry('h-hoy', TODAY_KEY);
    expect(
      getHabitPeriodStats(
        todayHabit,
        new Map([[todayEntry.date, todayEntry]]),
        period,
        TODAY_KEY,
      ),
    ).toMatchObject({ completed: 1, expected: 1, rate: 1 });
  });

  it('respeta los días concretos y las veces por semana', () => {
    const correr = makeHabit({
      id: 'h-correr',
      name: 'Correr',
      nameKey: 'correr',
      icon: 'run',
      frequency: { type: 'weekdays', days: [1, 3, 5] },
    });
    // Semana: lunes 21, miércoles 23, viernes 25. Hoy es jueves 24.
    const entries = [makeEntry('h-correr', '2026-12-21')];
    const map = new Map(entries.map((entry) => [entry.date, entry]));
    expect(getHabitPeriodStats(correr, map, period, TODAY_KEY)).toEqual({
      habitId: 'h-correr',
      completed: 1,
      relapses: 0,
      expected: 2,
      missed: 1,
      rate: 0.5,
    });

    // El viernes pendiente no suma oportunidad, pero un viernes pasado sí.
    const pastWeek = getPeriodForDate('week', '2026-12-20');
    expect(
      getHabitPeriodStats(
        correr,
        new Map(entries.map((entry) => [entry.date, entry])),
        pastWeek,
        '2026-12-21',
      ),
    ).toMatchObject({ completed: 0, expected: 3, missed: 3, rate: 0 });

    // Un registro en un día no programado no altera el cumplimiento.
    const offDayEntries = [makeEntry('h-correr', '2026-12-22')];
    expect(
      getHabitPeriodStats(
        correr,
        new Map(offDayEntries.map((entry) => [entry.date, entry])),
        period,
        TODAY_KEY,
      ),
    ).toEqual({ habitId: 'h-correr', completed: 0, relapses: 0, expected: 2, missed: 2, rate: 0 });

    const escribir = makeHabit({
      id: 'h-escribir',
      name: 'Escribir',
      nameKey: 'escribir',
      icon: 'journal',
      frequency: { type: 'weekly', timesPerWeek: 3 },
    });
    // Lunes y martes hechos; hoy jueves pendiente -> 3 días activos.
    const partialEntries = [
      makeEntry('h-escribir', '2026-12-21'),
      makeEntry('h-escribir', '2026-12-22'),
    ];
    const partialMap = new Map(partialEntries.map((entry) => [entry.date, entry]));
    expect(getHabitPeriodStats(escribir, partialMap, period, TODAY_KEY)).toMatchObject({
      completed: 2,
      expected: 1,
      missed: 0,
      rate: 1,
    });

    // Semana completa ya cerrada: el objetivo semanal es exactamente 3.
    expect(
      getHabitPeriodStats(escribir, partialMap, period, '2026-12-28'),
    ).toMatchObject({ completed: 2, expected: 3, missed: 1, rate: 2 / 3 });
  });

  it('cuenta recaídas, archivo y creación a mitad del periodo', () => {
    const fumar = makeHabit({
      id: 'h-fumar',
      name: 'Dejar de fumar',
      nameKey: 'dejar de fumar',
      kind: 'quit',
      icon: 'smoke',
      tone: 'rose',
      target: null,
    });
    const entries = [
      makeEntry('h-fumar', '2026-12-21'),
      makeEntry('h-fumar', '2026-12-22', 'relapse'),
      makeEntry('h-fumar', '2026-12-23'),
    ];
    expect(
      getHabitPeriodStats(
        fumar,
        new Map(entries.map((entry) => [entry.date, entry])),
        period,
        TODAY_KEY,
      ),
    ).toEqual({
      habitId: 'h-fumar',
      completed: 2,
      relapses: 1,
      expected: 3,
      missed: 1,
      rate: 2 / 3,
    });

    const archivado = makeHabit({
      id: 'h-archivado',
      status: 'archived',
      archivedAt: isoAt('2026-12-10', 18),
    });
    // Antes de archivar: 7, 8 y 9 completados; 10 archivado sin registro.
    const archivedEntries = entriesFor('h-archivado', [
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ]);
    const archivedPeriod = getPeriodForDate('week', '2026-12-09');
    expect(
      getHabitPeriodStats(
        archivado,
        new Map(archivedEntries.map((entry) => [entry.date, entry])),
        archivedPeriod,
        TODAY_KEY,
      ),
    ).toMatchObject({ completed: 3, expected: 4, missed: 1, rate: 0.75 });
    // Después de archivar no tiene oportunidades.
    expect(
      getHabitPeriodStats(
        archivado,
        new Map(archivedEntries.map((entry) => [entry.date, entry])),
        period,
        TODAY_KEY,
      ),
    ).toMatchObject({ expected: 0, rate: null });

    const creado = makeHabit({
      id: 'h-creado',
      createdAt: isoAt('2026-12-23'),
    });
    const createdEntry = makeEntry('h-creado', '2026-12-23');
    expect(
      getHabitPeriodStats(
        creado,
        new Map([[createdEntry.date, createdEntry]]),
        period,
        TODAY_KEY,
      ),
    ).toMatchObject({ completed: 1, expected: 1, rate: 1 });
  });
});

describe('resumen, comparación y rankings', () => {
  it('compara el periodo con el anterior usando puntos porcentuales', () => {
    const leer = makeHabit({ id: 'leer', name: 'Leer', nameKey: 'leer' });
    const correr = makeHabit({
      id: 'correr',
      name: 'Correr',
      nameKey: 'correr',
      icon: 'run',
      frequency: { type: 'weekdays', days: [1, 3, 5] },
    });
    const entries = [
      // Semana del 14 al 20: Leer 5/7, Correr 2/3.
      ...entriesFor('leer', [
        '2026-12-14',
        '2026-12-15',
        '2026-12-16',
        '2026-12-17',
        '2026-12-18',
      ]),
      ...entriesFor('correr', ['2026-12-14', '2026-12-16']),
      // Semana anterior (7 al 13): Leer 3/7, Correr 1/3.
      ...entriesFor('leer', ['2026-12-07', '2026-12-08', '2026-12-09']),
      ...entriesFor('correr', ['2026-12-07']),
    ];

    const stats = getPeriodStatistics(
      [leer, correr],
      entries,
      'week',
      '2026-12-16',
      '2026-12-21',
    );

    expect(stats.period.startKey).toBe('2026-12-14');
    expect(stats.previousPeriod.startKey).toBe('2026-12-07');
    expect(stats.totals).toEqual({
      completed: 7,
      relapses: 0,
      expected: 10,
      missed: 3,
      rate: 0.7,
      habitCount: 2,
    });
    expect(stats.previousTotals).toMatchObject({
      completed: 4,
      expected: 10,
      rate: 0.4,
      habitCount: 2,
    });
    // 70 % actual frente a 40 % anterior.
    expect(stats.comparison).toEqual({
      rateDeltaPoints: 30,
      completedDelta: 3,
      trend: 'up',
    });
    expect(stats.hasData).toBe(true);
    expect(stats.byHabit.map((item) => [item.habitId, Math.round((item.rate ?? 0) * 100)])).toEqual([
      ['leer', 71],
      ['correr', 67],
    ]);
    expect(stats.ranking.mostConsistent.map((item) => item.habitId)).toEqual([
      'leer',
      'correr',
    ]);
    expect(stats.ranking.mostDifficult.map((item) => item.habitId)).toEqual([
      'correr',
      'leer',
    ]);
    expect(stats.previousByHabit.get('leer')).toMatchObject({ completed: 3, expected: 7 });

    // Un periodo sin datos anteriores deja la comparación sin valor.
    const firstWeek = getPeriodStatistics(
      [leer],
      entriesFor('leer', ['2026-12-14']),
      'week',
      '2026-12-16',
      '2026-12-21',
    );
    // El hábito ya existía desde noviembre, así que la semana anterior tiene 0 %.
    expect(firstWeek.previousTotals.rate).toBe(0);
    expect(firstWeek.comparison.trend).toBe('up');

    const futureHabit = makeHabit({
      id: 'nuevo',
      createdAt: isoAt('2026-12-14'),
    });
    const emptyPrevious = getPeriodStatistics(
      [futureHabit],
      entriesFor('nuevo', ['2026-12-14']),
      'week',
      '2026-12-16',
      '2026-12-21',
    );
    expect(emptyPrevious.previousTotals.rate).toBeNull();
    expect(emptyPrevious.comparison).toEqual({
      rateDeltaPoints: null,
      completedDelta: 1,
      trend: 'none',
    });
  });

  it('ordena los hábitos más constantes y más difíciles con desempates estables', () => {
    const a = makeHabit({ id: 'a', name: 'A', nameKey: 'a' });
    const b = makeHabit({ id: 'b', name: 'B', nameKey: 'b' });
    const c = makeHabit({ id: 'c', name: 'C', nameKey: 'c' });
    const d = makeHabit({ id: 'd', name: 'D', nameKey: 'd' });
    const e = makeHabit({ id: 'e', name: 'E', nameKey: 'e', createdAt: isoAt('2026-12-20') });
    const archivado = makeHabit({
      id: 'f',
      name: 'F',
      nameKey: 'f',
      status: 'archived',
      archivedAt: isoAt('2026-12-01'),
    });
    const week = [
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ];
    const entries = [
      ...entriesFor('a', week),
      ...entriesFor('b', week.slice(0, 4)),
      ...entriesFor('c', week.slice(0, 4)),
      ...entriesFor('e', ['2026-12-20']),
    ];

    const stats = getPeriodStatistics(
      [a, b, c, d, e, archivado],
      entries,
      'week',
      '2026-12-16',
      '2026-12-21',
    );

    expect(stats.byHabit.map((item) => item.habitId)).toEqual(['a', 'e', 'b', 'c', 'd']);
    expect(stats.ranking.mostConsistent.map((item) => item.habitId)).toEqual(['a', 'e', 'b']);
    expect(stats.ranking.mostDifficult.map((item) => item.habitId)).toEqual(['d', 'b', 'c']);
    expect(stats.byHabit.find((item) => item.habitId === 'd')).toMatchObject({
      completed: 0,
      expected: 7,
      rate: 0,
    });
    expect(stats.previousByHabit.get('f')).toMatchObject({ rate: null });
  });
});

describe('evolución histórica y formatos', () => {
  it('construye la serie semanal terminando en el periodo seleccionado', () => {
    const leer = makeHabit({ id: 'leer', createdAt: isoAt('2026-12-14') });
    const entries = [
      ...entriesFor('leer', ['2026-12-14', '2026-12-15', '2026-12-16']),
      ...entriesFor('leer', ['2026-12-21']),
    ];

    const series = getEvolutionSeries(
      [leer],
      entries,
      'week',
      '2026-12-21',
      '2026-12-21',
      3,
    );

    expect(series.map((point) => point.period.startKey)).toEqual([
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
    ]);
    expect(series[0]).toMatchObject({ rate: null, completed: 0, expected: 0, isCurrent: false });
    expect(series[1]).toMatchObject({
      completed: 3,
      expected: 7,
      rate: 3 / 7,
      isCurrent: false,
    });
    // Hoy lunes está completado: única oportunidad de la semana en curso.
    expect(series[2]).toMatchObject({
      completed: 1,
      expected: 1,
      rate: 1,
      isCurrent: true,
    });
    expect(series[2].period.chartLabel).toBe('21 dic');
  });

  it('construye la serie mensual con el periodo actual marcado', () => {
    const leer = makeHabit({ id: 'leer', createdAt: isoAt('2026-11-01') });
    const entries = [
      ...entriesFor('leer', ['2026-11-02', '2026-11-03', '2026-11-04']),
      ...entriesFor('leer', ['2026-12-01', '2026-12-02']),
    ];

    const series = getEvolutionSeries(
      [leer],
      entries,
      'month',
      '2026-12-10',
      '2026-12-24',
      3,
    );

    expect(series.map((point) => point.period.startKey)).toEqual([
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
    ]);
    expect(series[0]).toMatchObject({ rate: null, isCurrent: false });
    expect(series[1]).toMatchObject({ completed: 3, expected: 30, isCurrent: false });
    // Diciembre: 1, 2 completados; 24 (hoy) pendiente -> 23 oportunidades.
    expect(series[2]).toMatchObject({ completed: 2, expected: 23, isCurrent: true });
    expect(series[2].period.chartLabel).toBe('dic 2026');
  });

  it('formatea porcentajes, diferencias y etiquetas de comparación', () => {
    expect(formatRatePercent(null)).toBe('—');
    expect(formatRatePercent(0)).toBe('0 %');
    expect(formatRatePercent(2 / 3)).toBe('67 %');
    expect(formatRatePercent(1.3)).toBe('100 %');

    expect(formatRateDelta(null)).toBe('Sin comparación');
    expect(formatRateDelta(30)).toBe('+30 pts');
    expect(formatRateDelta(0)).toBe('0 pts');
    expect(formatRateDelta(-4)).toBe('-4 pts');

    expect(formatCompletedDelta(0)).toBe('Sin cambios');
    expect(formatCompletedDelta(1)).toBe('1 completado más');
    expect(formatCompletedDelta(-2)).toBe('2 completados menos');

    expect(getComparisonLabel('week')).toBe('vs. semana anterior');
    expect(getComparisonLabel('month')).toBe('vs. mes anterior');
  });
});
