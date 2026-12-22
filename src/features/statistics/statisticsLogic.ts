import {
  addDaysToKey,
  addMonthsToKey,
  formatMonthYearFromKey,
  getIsoWeekday,
  getMonthStartKey,
  getWeekDateKeys,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  parseDateKey,
  toDateKey,
} from '@/core/utils/date';
import type { Habit, HabitEntry } from '@/features/habits/types';

export type StatisticsPeriodType = 'week' | 'month';

/** Número de periodos que muestra el gráfico de evolución. */
export const WEEKLY_EVOLUTION_LENGTH = 8;
export const MONTHLY_EVOLUTION_LENGTH = 6;

/** Máximo de hábitos que se muestran en cada ranking. */
export const RANKING_LENGTH = 3;

export interface StatisticsPeriod {
  type: StatisticsPeriodType;
  /** Primer día natural del periodo (lunes o día 1 del mes). */
  startKey: string;
  /** Último día natural del periodo (domingo o último día del mes). */
  endKey: string;
  /** Etiqueta larga en español, p. ej. «Semana del 21 al 27 de diciembre de 2026». */
  label: string;
  /** Etiqueta corta para el eje del gráfico, p. ej. «21 dic» o «dic 2026». */
  chartLabel: string;
}

function getMonthEndKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

function formatWeekLabel(startKey: string, endKey: string): string {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const startDay = start.getDate();
  const endDay = end.getDate();
  const startMonth = MONTH_NAMES[start.getMonth()].toLowerCase();
  const endMonth = MONTH_NAMES[end.getMonth()].toLowerCase();
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();

  if (startYear === endYear && start.getMonth() === end.getMonth()) {
    return `Semana del ${startDay} al ${endDay} de ${startMonth} de ${startYear}`;
  }
  if (startYear === endYear) {
    return `Semana del ${startDay} de ${startMonth} al ${endDay} de ${endMonth} de ${startYear}`;
  }
  return `Semana del ${startDay} de ${startMonth} de ${startYear} al ${endDay} de ${endMonth} de ${endYear}`;
}

/** Periodo natural (semana de lunes a domingo o mes completo) que contiene la fecha. */
export function getPeriodForDate(
  type: StatisticsPeriodType,
  dateKey: string,
): StatisticsPeriod {
  if (type === 'week') {
    const weekKeys = getWeekDateKeys(dateKey);
    const startKey = weekKeys[0];
    const endKey = weekKeys[6];
    const start = parseDateKey(startKey);
    return {
      type,
      startKey,
      endKey,
      label: formatWeekLabel(startKey, endKey),
      chartLabel: `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]}`,
    };
  }

  const startKey = getMonthStartKey(dateKey);
  const endKey = getMonthEndKey(startKey);
  const start = parseDateKey(startKey);
  return {
    type,
    startKey,
    endKey,
    label: formatMonthYearFromKey(startKey),
    chartLabel: `${MONTH_SHORT_NAMES[start.getMonth()]} ${start.getFullYear()}`,
  };
}

export function getCurrentPeriod(
  type: StatisticsPeriodType,
  todayKey: string,
): StatisticsPeriod {
  return getPeriodForDate(type, todayKey);
}

/** Desplaza un periodo el número de semanas o meses indicado (puede ser negativo). */
export function shiftPeriod(period: StatisticsPeriod, amount: number): StatisticsPeriod {
  const anchorKey =
    period.type === 'week'
      ? addDaysToKey(period.startKey, amount * 7)
      : addMonthsToKey(period.startKey, amount);
  return getPeriodForDate(period.type, anchorKey);
}

export function isCurrentPeriod(period: StatisticsPeriod, todayKey: string): boolean {
  return period.startKey === getCurrentPeriod(period.type, todayKey).startKey;
}

/** Evita navegar a periodos que todavía no han empezado. */
export function canGoToNextPeriod(period: StatisticsPeriod, todayKey: string): boolean {
  return shiftPeriod(period, 1).startKey <= getCurrentPeriod(period.type, todayKey).startKey;
}

export interface HabitPeriodStats {
  habitId: string;
  completed: number;
  relapses: number;
  expected: number;
  missed: number;
  /** Cumplimiento 0–1, o null si el hábito no tuvo oportunidades ni registros. */
  rate: number | null;
}

export interface PeriodTotals {
  completed: number;
  relapses: number;
  expected: number;
  missed: number;
  rate: number | null;
  /** Hábitos con algún dato (oportunidad o registro) en el periodo. */
  habitCount: number;
}

export type PeriodTrend = 'up' | 'down' | 'same' | 'none';

export interface PeriodComparison {
  /** Diferencia en puntos porcentuales frente al periodo anterior. */
  rateDeltaPoints: number | null;
  completedDelta: number;
  trend: PeriodTrend;
}

export interface PeriodStatistics {
  period: StatisticsPeriod;
  previousPeriod: StatisticsPeriod;
  totals: PeriodTotals;
  previousTotals: PeriodTotals;
  comparison: PeriodComparison;
  /** Hábitos con datos en el periodo, ordenados de mayor a menor cumplimiento. */
  byHabit: HabitPeriodStats[];
  previousByHabit: Map<string, HabitPeriodStats>;
  ranking: {
    mostConsistent: HabitPeriodStats[];
    mostDifficult: HabitPeriodStats[];
  };
  hasData: boolean;
}

type HabitEntryMap = ReadonlyMap<string, HabitEntry>;

function localDateKeyFromTimestamp(timestamp: string): string | null {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return toDateKey(date);
}

function indexEntries(entries: readonly HabitEntry[]): Map<string, Map<string, HabitEntry>> {
  const index = new Map<string, Map<string, HabitEntry>>();
  for (const entry of entries) {
    let byDate = index.get(entry.habitId);
    if (!byDate) {
      byDate = new Map<string, HabitEntry>();
      index.set(entry.habitId, byDate);
    }
    byDate.set(entry.date, entry);
  }
  return index;
}

const EMPTY_ENTRY_MAP: HabitEntryMap = new Map<string, HabitEntry>();

function emptyHabitStats(habitId: string): HabitPeriodStats {
  return { habitId, completed: 0, relapses: 0, expected: 0, missed: 0, rate: null };
}

/**
 * Calcula el cumplimiento de un hábito en un periodo.
 *
 * - Solo cuentan los días en que el hábito estaba activo (desde su creación
 *   hasta hoy y, si está archivado, hasta la fecha de archivo).
 * - Los hábitos diarios y a abandonar esperan un registro cada día activo.
 * - Los de días concretos solo esperan los días de su programación.
 * - Los de «veces por semana» prorratean su objetivo semanal según los días
 *   activos del periodo (redondeado, mínimo 1 si ya hubo algún día).
 * - Si hoy sigue pendiente no se cuenta como oportunidad perdida.
 * - El cumplimiento se limita al 100 % aunque haya registros extra.
 */
export function getHabitPeriodStats(
  habit: Habit,
  entryMap: HabitEntryMap,
  period: StatisticsPeriod,
  todayKey: string,
): HabitPeriodStats {
  const createdKey = localDateKeyFromTimestamp(habit.createdAt);
  if (!createdKey) return emptyHabitStats(habit.id);

  const startKey = period.startKey > createdKey ? period.startKey : createdKey;
  let endKey = period.endKey < todayKey ? period.endKey : todayKey;

  if (habit.status === 'archived' && habit.archivedAt) {
    const archivedKey = localDateKeyFromTimestamp(habit.archivedAt);
    if (archivedKey && archivedKey < endKey) endKey = archivedKey;
  }

  if (startKey > endKey) return emptyHabitStats(habit.id);

  // El día de hoy pendiente aún no es una oportunidad perdida.
  if (endKey === todayKey && !entryMap.has(todayKey)) {
    endKey = addDaysToKey(endKey, -1);
  }
  if (startKey > endKey) return emptyHabitStats(habit.id);

  let completed = 0;
  let relapses = 0;
  let expected = 0;
  let activeDays = 0;
  let cursor = startKey;

  while (cursor <= endKey) {
    activeDays += 1;
    const entry = entryMap.get(cursor);
    const scheduled =
      habit.kind === 'quit' ||
      habit.frequency.type !== 'weekdays' ||
      habit.frequency.days.includes(getIsoWeekday(cursor));

    if (scheduled) {
      if (entry?.status === 'completed') completed += 1;
      else if (entry?.status === 'relapse') relapses += 1;

      if (habit.kind === 'quit' || habit.frequency.type === 'daily') {
        expected += 1;
      } else if (habit.frequency.type === 'weekdays') {
        expected += 1;
      }
    }
    cursor = addDaysToKey(cursor, 1);
  }

  if (habit.kind === 'build' && habit.frequency.type === 'weekly') {
    expected =
      activeDays > 0
        ? Math.max(1, Math.round((habit.frequency.timesPerWeek * activeDays) / 7))
        : 0;
  }

  if (expected === 0 && completed === 0 && relapses === 0) {
    return emptyHabitStats(habit.id);
  }

  const missed = Math.max(0, expected - completed);
  const rate = expected > 0 ? Math.min(1, completed / expected) : 1;

  return { habitId: habit.id, completed, relapses, expected, missed, rate };
}

function summarize(stats: readonly HabitPeriodStats[]): PeriodTotals {
  let completed = 0;
  let relapses = 0;
  let expected = 0;
  let missed = 0;
  let habitCount = 0;

  for (const item of stats) {
    completed += item.completed;
    relapses += item.relapses;
    expected += item.expected;
    missed += item.missed;
    if (item.rate !== null) habitCount += 1;
  }

  const rate =
    expected > 0 ? Math.min(1, completed / expected) : completed > 0 ? 1 : null;

  return { completed, relapses, expected, missed, rate, habitCount };
}

function getHabitsStats(
  habits: readonly Habit[],
  index: Map<string, Map<string, HabitEntry>>,
  period: StatisticsPeriod,
  todayKey: string,
): HabitPeriodStats[] {
  return habits.map((habit) =>
    getHabitPeriodStats(habit, index.get(habit.id) ?? EMPTY_ENTRY_MAP, period, todayKey),
  );
}

/** Estadísticas completas de un periodo y comparación con el anterior. */
export function getPeriodStatistics(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  type: StatisticsPeriodType,
  anchorKey: string,
  todayKey: string,
): PeriodStatistics {
  const period = getPeriodForDate(type, anchorKey);
  const previousPeriod = shiftPeriod(period, -1);
  const index = indexEntries(entries);

  const currentStats = getHabitsStats(habits, index, period, todayKey);
  const previousStats = getHabitsStats(habits, index, previousPeriod, todayKey);

  const totals = summarize(currentStats);
  const previousTotals = summarize(previousStats);

  const currentPercent = totals.rate === null ? null : Math.round(totals.rate * 100);
  const previousPercent =
    previousTotals.rate === null ? null : Math.round(previousTotals.rate * 100);
  const rateDeltaPoints =
    currentPercent !== null && previousPercent !== null
      ? currentPercent - previousPercent
      : null;
  const trend: PeriodTrend =
    rateDeltaPoints === null
      ? 'none'
      : rateDeltaPoints > 0
        ? 'up'
        : rateDeltaPoints < 0
          ? 'down'
          : 'same';

  const order = new Map(habits.map((habit, position) => [habit.id, position]));
  const positionOf = (stats: HabitPeriodStats) => order.get(stats.habitId) ?? 0;

  const byHabit = currentStats
    .filter((stats) => stats.rate !== null)
    .sort((a, b) => {
      const rateDiff = (b.rate ?? 0) - (a.rate ?? 0);
      if (rateDiff !== 0) return rateDiff;
      if (b.expected !== a.expected) return b.expected - a.expected;
      if (b.completed !== a.completed) return b.completed - a.completed;
      return positionOf(a) - positionOf(b);
    });

  const mostConsistent = [...byHabit]
    .sort((a, b) => {
      const rateDiff = (b.rate ?? 0) - (a.rate ?? 0);
      if (rateDiff !== 0) return rateDiff;
      if (b.expected !== a.expected) return b.expected - a.expected;
      if (b.completed !== a.completed) return b.completed - a.completed;
      return positionOf(a) - positionOf(b);
    })
    .slice(0, RANKING_LENGTH);

  const mostDifficult = [...byHabit]
    .sort((a, b) => {
      const rateDiff = (a.rate ?? 0) - (b.rate ?? 0);
      if (rateDiff !== 0) return rateDiff;
      if (b.expected !== a.expected) return b.expected - a.expected;
      if (a.completed !== b.completed) return a.completed - b.completed;
      return positionOf(a) - positionOf(b);
    })
    .slice(0, RANKING_LENGTH);

  const previousByHabit = new Map(
    previousStats.map((stats) => [stats.habitId, stats] as const),
  );

  return {
    period,
    previousPeriod,
    totals,
    previousTotals,
    comparison: {
      rateDeltaPoints,
      completedDelta: totals.completed - previousTotals.completed,
      trend,
    },
    byHabit,
    previousByHabit,
    ranking: { mostConsistent, mostDifficult },
    hasData: byHabit.length > 0,
  };
}

export interface EvolutionPoint {
  period: StatisticsPeriod;
  rate: number | null;
  completed: number;
  expected: number;
  relapses: number;
  isCurrent: boolean;
}

/**
 * Serie de evolución de los últimos periodos que terminan en el periodo
 * seleccionado. Los periodos sin datos tienen `rate: null`.
 */
export function getEvolutionSeries(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  type: StatisticsPeriodType,
  anchorKey: string,
  todayKey: string,
  count: number = type === 'week' ? WEEKLY_EVOLUTION_LENGTH : MONTHLY_EVOLUTION_LENGTH,
): EvolutionPoint[] {
  const selected = getPeriodForDate(type, anchorKey);
  const current = getCurrentPeriod(type, todayKey);
  const index = indexEntries(entries);
  const points: EvolutionPoint[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const period = shiftPeriod(selected, -offset);
    const totals = summarize(getHabitsStats(habits, index, period, todayKey));
    points.push({
      period,
      rate: totals.rate,
      completed: totals.completed,
      expected: totals.expected,
      relapses: totals.relapses,
      isCurrent: period.startKey === current.startKey,
    });
  }

  return points;
}

/** «72 %» o «—» si no hay datos. */
export function formatRatePercent(rate: number | null): string {
  if (rate === null) return '—';
  const clamped = Math.min(1, Math.max(0, rate));
  return `${Math.round(clamped * 100)} %`;
}

/** «+12 pts», «-4 pts» o «Sin comparación». */
export function formatRateDelta(deltaPoints: number | null): string {
  if (deltaPoints === null) return 'Sin comparación';
  if (deltaPoints > 0) return `+${deltaPoints} pts`;
  return `${deltaPoints} pts`;
}

/** «3 completados más», «1 completado menos» o «Sin cambios». */
export function formatCompletedDelta(delta: number): string {
  if (delta === 0) return 'Sin cambios';
  const absolute = Math.abs(delta);
  const noun = absolute === 1 ? 'completado' : 'completados';
  return `${absolute} ${noun} ${delta > 0 ? 'más' : 'menos'}`;
}

export function getComparisonLabel(type: StatisticsPeriodType): string {
  return type === 'week' ? 'vs. semana anterior' : 'vs. mes anterior';
}
