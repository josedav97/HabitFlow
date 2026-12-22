import { isValidDateKey } from '@/core/utils/date';
import { getScheduledHabits, getTodayStatus } from '@/features/habits/habitFormat';
import type { Habit, HabitEntry } from '@/features/habits/types';
import { DEFAULT_REMINDER_TIME, type ReminderSettings } from './types';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidReminderTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

export function createDefaultReminder(
  profileId: string,
  nowIso: string = new Date().toISOString(),
): ReminderSettings {
  return {
    profileId,
    enabled: false,
    time: DEFAULT_REMINDER_TIME,
    lastNotifiedDate: null,
    updatedAt: nowIso,
  };
}

/** Sanea un registro leído de IndexedDB para tolerar datos heredados o corruptos. */
export function sanitizeReminderRecord(
  value: unknown,
  profileId: string,
): ReminderSettings {
  if (!value || typeof value !== 'object') {
    return createDefaultReminder(profileId);
  }
  const record = value as Record<string, unknown>;
  return {
    profileId,
    enabled: record.enabled === true,
    time: isValidReminderTime(record.time) ? record.time : DEFAULT_REMINDER_TIME,
    lastNotifiedDate:
      typeof record.lastNotifiedDate === 'string' &&
      isValidDateKey(record.lastNotifiedDate)
        ? record.lastNotifiedDate
        : null,
    updatedAt:
      typeof record.updatedAt === 'string' ? record.updatedAt : new Date().toISOString(),
  };
}

/**
 * Indica si toca enviar el recordatorio en este instante. Se permite que se
 * envíe aunque la hora exacta ya haya pasado (por ejemplo, al abrir la app más
 * tarde), pero solo una vez por día.
 */
export function isReminderDue(
  settings: ReminderSettings,
  now: Date,
  todayKey: string,
): boolean {
  if (!settings.enabled || !isValidReminderTime(settings.time)) return false;
  if (settings.lastNotifiedDate === todayKey) return false;
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes(),
  ).padStart(2, '0')}`;
  return currentTime >= settings.time;
}

/** Hábitos activos programados para hoy que aún no tienen registro. */
export function getPendingHabitsForReminder(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  todayKey: string,
): Habit[] {
  return getScheduledHabits(habits, todayKey).filter(
    (habit) => getTodayStatus(habit, entries, todayKey) === 'pending',
  );
}

function formatNameList(names: readonly string[]): string {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} y ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

export interface ReminderNotificationContent {
  title: string;
  body: string;
}

/**
 * Construye el contenido del recordatorio diario a partir de los hábitos
 * pendientes. Devuelve `null` si hoy ya no queda nada pendiente.
 */
export function buildReminderNotification(
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  todayKey: string,
): ReminderNotificationContent | null {
  const pending = getPendingHabitsForReminder(habits, entries, todayKey);
  if (pending.length === 0) return null;

  const visible = pending.slice(0, 3).map((habit) => `«${habit.name}»`);
  const list =
    pending.length > 3
      ? `${visible.join(', ')} y ${pending.length - 3} más`
      : formatNameList(visible);

  return {
    title: 'HabitFlow · Recordatorio diario',
    body:
      pending.length === 1
        ? `Te queda 1 hábito pendiente hoy: ${list}.`
        : `Te quedan ${pending.length} hábitos pendientes hoy: ${list}.`,
  };
}
