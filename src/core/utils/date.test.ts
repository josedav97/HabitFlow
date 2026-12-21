import { describe, expect, it } from 'vitest';
import {
  addDaysToKey,
  formatLongDateFromKey,
  getIsoWeekday,
  getWeekDateKeys,
  isValidDateKey,
  parseDateKey,
  toDateKey,
} from './date';

describe('utilidades de fecha', () => {
  it('convierte fechas locales a claves YYYY-MM-DD y viceversa', () => {
    expect(toDateKey(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-20');
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');

    const parsed = parseDateKey('2026-12-20');
    expect([parsed.getFullYear(), parsed.getMonth(), parsed.getDate()]).toEqual([2026, 11, 20]);
  });

  it('valida claves de fecha reales', () => {
    expect(isValidDateKey('2026-12-20')).toBe(true);
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('20-12-2026')).toBe(false);
    expect(isValidDateKey('')).toBe(false);
  });

  it('calcula el día ISO de la semana (lunes = 1, domingo = 7)', () => {
    expect(getIsoWeekday('2026-12-14')).toBe(1);
    expect(getIsoWeekday('2026-12-16')).toBe(3);
    expect(getIsoWeekday('2026-12-20')).toBe(7);
  });

  it('suma días respetando cambios de mes y año', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysToKey('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('obtiene la semana completa de lunes a domingo', () => {
    expect(getWeekDateKeys('2026-12-20')).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(getWeekDateKeys('2026-12-16')[0]).toBe('2026-12-14');
    expect(getWeekDateKeys('2026-12-16')[6]).toBe('2026-12-20');
  });

  it('formatea la fecha larga a partir de la clave', () => {
    expect(formatLongDateFromKey('2026-12-20')).toBe('Domingo, 20 de diciembre');
  });
});
