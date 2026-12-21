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

function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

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
