import { describe, expect, it } from 'vitest';
import type { Habit, HabitEntry } from '@/features/habits/types';
import {
  buildReminderNotification,
  createDefaultReminder,
  getPendingHabitsForReminder,
  isReminderDue,
  isValidReminderTime,
  sanitizeReminderRecord,
} from './reminderLogic';
import type { ReminderSettings } from './types';

const BASE_HABIT: Habit = {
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
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function habit(overrides: Partial<Habit> = {}): Habit {
  return { ...BASE_HABIT, ...overrides };
}

function entry(overrides: Partial<HabitEntry> = {}): HabitEntry {
  return {
    id: `${overrides.habitId ?? 'h1'}:${overrides.date ?? '2026-12-21'}`,
    profileId: 'p1',
    habitId: 'h1',
    date: '2026-12-21',
    status: 'completed',
    count: 20,
    note: null,
    createdAt: '2026-12-21T10:00:00.000Z',
    updatedAt: '2026-12-21T10:00:00.000Z',
    ...overrides,
  };
}

const SETTINGS: ReminderSettings = {
  profileId: 'p1',
  enabled: true,
  time: '20:00',
  lastNotifiedDate: null,
  updatedAt: '2026-12-01T10:00:00.000Z',
};

describe('lógica de recordatorios', () => {
  it('valida horas HH:MM y crea ajustes por defecto desactivados', () => {
    expect(isValidReminderTime('00:00')).toBe(true);
    expect(isValidReminderTime('23:59')).toBe(true);
    expect(isValidReminderTime('24:00')).toBe(false);
    expect(isValidReminderTime('9:00')).toBe(false);
    expect(isValidReminderTime('20:60')).toBe(false);
    expect(isValidReminderTime(null)).toBe(false);

    expect(createDefaultReminder('p1', '2026-12-01T10:00:00.000Z')).toEqual({
      profileId: 'p1',
      enabled: false,
      time: '20:00',
      lastNotifiedDate: null,
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
  });

  it('sanea registros heredados o corruptos sin perder el perfil', () => {
    expect(sanitizeReminderRecord(null, 'p1')).toMatchObject({
      profileId: 'p1',
      enabled: false,
      time: '20:00',
      lastNotifiedDate: null,
    });
    expect(
      sanitizeReminderRecord(
        {
          enabled: 'sí',
          time: '99:99',
          lastNotifiedDate: '2026-02-31',
          updatedAt: 123,
        },
        'p1',
      ),
    ).toMatchObject({
      profileId: 'p1',
      enabled: false,
      time: '20:00',
      lastNotifiedDate: null,
      updatedAt: expect.any(String),
    });
    expect(
      sanitizeReminderRecord(
        {
          enabled: true,
          time: '07:30',
          lastNotifiedDate: '2026-12-21',
          updatedAt: '2026-12-20T10:00:00.000Z',
        },
        'p1',
      ),
    ).toEqual({
      profileId: 'p1',
      enabled: true,
      time: '07:30',
      lastNotifiedDate: '2026-12-21',
      updatedAt: '2026-12-20T10:00:00.000Z',
    });
  });

  it('decide cuándo toca enviar el recordatorio una vez al día', () => {
    const at = (hours: number, minutes: number) => new Date(2026, 11, 21, hours, minutes, 0);

    expect(isReminderDue(SETTINGS, at(19, 59), '2026-12-21')).toBe(false);
    expect(isReminderDue(SETTINGS, at(20, 0), '2026-12-21')).toBe(true);
    expect(isReminderDue(SETTINGS, at(21, 30), '2026-12-21')).toBe(true);
    expect(
      isReminderDue({ ...SETTINGS, lastNotifiedDate: '2026-12-21' }, at(20, 5), '2026-12-21'),
    ).toBe(false);
    expect(isReminderDue({ ...SETTINGS, enabled: false }, at(20, 5), '2026-12-21')).toBe(false);
    expect(isReminderDue({ ...SETTINGS, time: 'invalida' }, at(20, 5), '2026-12-21')).toBe(false);
    expect(
      isReminderDue({ ...SETTINGS, lastNotifiedDate: '2026-12-20' }, at(20, 5), '2026-12-21'),
    ).toBe(true);
  });

  it('encuentra solo hábitos activos programados y pendientes hoy', () => {
    const completed = habit({ id: 'h2', name: 'Correr', nameKey: 'correr' });
    const archived = habit({ id: 'h3', status: 'archived', archivedAt: '2026-12-10T10:00:00.000Z' });
    const tuesdayOnly = habit({
      id: 'h4',
      name: 'Inglés',
      nameKey: 'inglés',
      frequency: { type: 'weekdays', days: [2] },
    });
    const quit = habit({
      id: 'h5',
      name: 'Dejar de fumar',
      nameKey: 'dejar de fumar',
      kind: 'quit',
      icon: 'smoke',
      target: null,
    });

    // 21 de diciembre de 2026 es lunes.
    const pending = getPendingHabitsForReminder(
      [BASE_HABIT, completed, archived, tuesdayOnly, quit],
      [entry({ habitId: 'h2' })],
      '2026-12-21',
    );

    expect(pending.map((item) => item.id)).toEqual(['h1', 'h5']);
  });

  it('construye el texto del recordatorio y devuelve null sin pendientes', () => {
    expect(buildReminderNotification([BASE_HABIT], [entry()], '2026-12-21')).toBeNull();
    expect(buildReminderNotification([], [], '2026-12-21')).toBeNull();

    expect(buildReminderNotification([BASE_HABIT], [], '2026-12-21')).toEqual({
      title: 'HabitFlow · Recordatorio diario',
      body: 'Te queda 1 hábito pendiente hoy: «Leer».',
    });

    const two = [
      BASE_HABIT,
      habit({ id: 'h2', name: 'Correr', nameKey: 'correr' }),
    ];
    expect(buildReminderNotification(two, [], '2026-12-21')?.body).toBe(
      'Te quedan 2 hábitos pendientes hoy: «Leer» y «Correr».',
    );

    const five = Array.from({ length: 5 }, (_, index) =>
      habit({ id: `h${index + 1}`, name: `Hábito ${index + 1}`, nameKey: `hábito ${index + 1}` }),
    );
    expect(buildReminderNotification(five, [], '2026-12-21')?.body).toBe(
      'Te quedan 5 hábitos pendientes hoy: «Hábito 1», «Hábito 2», «Hábito 3» y 2 más.',
    );
  });
});
