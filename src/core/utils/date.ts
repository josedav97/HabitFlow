const longDateFormatter = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const shortDateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const fullDateFormatter = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Nombres de los meses en español, de enero a diciembre. */
export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

/** Abreviaturas de los meses en minúscula, de enero a diciembre. */
export const MONTH_SHORT_NAMES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

/** Día de la semana en formato ISO: lunes = 1 … domingo = 7. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** «Domingo, 20 de diciembre» */
export function formatLongDate(date: Date = new Date()): string {
  return capitalize(longDateFormatter.format(date));
}

/** «20 dic 2026» a partir de una fecha ISO */
export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return shortDateFormatter.format(date).replace('.', '');
}

/**
 * Clave local de fecha `YYYY-MM-DD`. Se usa la fecha local (no UTC) para que
 * el día del hábito coincida con el día que ve la persona.
 */
export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Convierte `YYYY-MM-DD` en una fecha local a medianoche. */
export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseDateKey(value);
  return !Number.isNaN(date.getTime()) && toDateKey(date) === value;
}

/** Día ISO de la semana (lunes = 1 … domingo = 7) para una clave de fecha. */
export function getIsoWeekday(dateKey: string): IsoWeekday {
  const day = parseDateKey(dateKey).getDay();
  return (day === 0 ? 7 : day) as IsoWeekday;
}

export function addDaysToKey(dateKey: string, amount: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

/** Claves de lunes a domingo de la semana a la que pertenece `dateKey`. */
export function getWeekDateKeys(dateKey: string): string[] {
  const mondayOffset = getIsoWeekday(dateKey) - 1;
  return Array.from({ length: 7 }, (_, index) =>
    addDaysToKey(dateKey, index - mondayOffset),
  );
}

/** «Domingo, 20 de diciembre» a partir de una clave `YYYY-MM-DD`. */
export function formatLongDateFromKey(dateKey: string): string {
  return formatLongDate(parseDateKey(dateKey));
}

/** «20 dic 2026» a partir de una clave `YYYY-MM-DD`, sin desfase de zona horaria. */
export function formatShortDateFromKey(dateKey: string): string {
  return shortDateFormatter.format(parseDateKey(dateKey)).replace('.', '');
}

/** «Domingo, 20 de diciembre de 2026» a partir de una clave `YYYY-MM-DD`. */
export function formatFullDateFromKey(dateKey: string): string {
  return capitalize(fullDateFormatter.format(parseDateKey(dateKey)));
}

/** «Diciembre 2026» a partir de cualquier clave del mes. */
export function formatMonthYearFromKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

/** Primer día del mes al que pertenece `dateKey`. */
export function getMonthStartKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return toDateKey(new Date(date.getFullYear(), date.getMonth(), 1));
}

/** Número de días del mes al que pertenece `dateKey`. */
export function getDaysInMonth(dateKey: string): number {
  const date = parseDateKey(dateKey);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** Suma o resta meses; el resultado siempre cae en el día 1 del mes. */
export function addMonthsToKey(dateKey: string, amount: number): string {
  const date = parseDateKey(dateKey);
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + amount, 1));
}

/**
 * Claves de la cuadrícula mensual completa, empezando en lunes. Incluye los
 * días de los meses vecinos necesarios para completar las semanas.
 */
export function getMonthGridKeys(dateKey: string): string[] {
  const firstKey = getMonthStartKey(dateKey);
  const offset = getIsoWeekday(firstKey) - 1;
  const total = Math.ceil((offset + getDaysInMonth(firstKey)) / 7) * 7;
  const first = parseDateKey(firstKey);
  return Array.from({ length: total }, (_, index) =>
    toDateKey(new Date(first.getFullYear(), first.getMonth(), 1 - offset + index)),
  );
}

/** Todas las claves de un año, de enero a diciembre. */
export function getYearDateKeys(year: number): string[] {
  const keys: string[] = [];
  const date = new Date(year, 0, 1);
  while (date.getFullYear() === year) {
    keys.push(toDateKey(date));
    date.setDate(date.getDate() + 1);
  }
  return keys;
}
