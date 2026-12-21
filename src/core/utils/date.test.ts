import { describe, expect, it } from 'vitest';
import {
  addDaysToKey,
  addMonthsToKey,
  formatFullDateFromKey,
  formatLongDateFromKey,
  formatMonthYearFromKey,
  formatShortDateFromKey,
  getIsoWeekday,
  getMonthGridKeys,
  getMonthStartKey,
  getWeekDateKeys,
  getYearDateKeys,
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

  it('formatea fechas completas, cortas y meses', () => {
    expect(formatFullDateFromKey('2026-12-21')).toBe('Lunes, 21 de diciembre de 2026');
    expect(formatShortDateFromKey('2026-12-21')).toBe('21 dic 2026');
    expect(formatMonthYearFromKey('2026-12-21')).toBe('Diciembre 2026');
    expect(formatMonthYearFromKey('2027-01-01')).toBe('Enero 2027');
  });

  it('suma meses y calcula el inicio y los días del mes', () => {
    expect(addMonthsToKey('2026-12-15', 1)).toBe('2027-01-01');
    expect(addMonthsToKey('2027-01-31', -1)).toBe('2026-12-01');
    expect(addMonthsToKey('2024-02-10', 1)).toBe('2024-03-01');
    expect(getMonthStartKey('2026-12-21')).toBe('2026-12-01');
  });

  it('construye la cuadrícula mensual de lunes a domingo', () => {
    const december = getMonthGridKeys('2026-12-21');
    // Diciembre de 2026 empieza en martes y tiene 31 días: 35 celdas.
    expect(december).toHaveLength(35);
    expect(december[0]).toBe('2026-11-30');
    expect(december[1]).toBe('2026-12-01');
    expect(december[34]).toBe('2027-01-03');

    const february = getMonthGridKeys('2026-02-10');
    // Febrero de 2026 empieza en domingo: 6 días del mes anterior y 28 propios.
    expect(february).toHaveLength(35);
    expect(february[0]).toBe('2026-01-26');
    expect(february[6]).toBe('2026-02-01');
    expect(february[33]).toBe('2026-02-28');

    const february2027 = getMonthGridKeys('2027-02-10');
    // Febrero de 2027 empieza en lunes y tiene 28 días: 28 celdas exactas.
    expect(february2027).toHaveLength(28);
    expect(february2027[0]).toBe('2027-02-01');
    expect(february2027[27]).toBe('2027-02-28');
  });

  it('enumera todos los días de un año, incluidos los bisiestos', () => {
    const normal = getYearDateKeys(2026);
    expect(normal).toHaveLength(365);
    expect(normal[0]).toBe('2026-01-01');
    expect(normal[364]).toBe('2026-12-31');

    const leap = getYearDateKeys(2024);
    expect(leap).toHaveLength(366);
    expect(leap).toContain('2024-02-29');
  });
});
