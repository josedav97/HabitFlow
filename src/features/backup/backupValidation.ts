import { isValidDateKey, type IsoWeekday } from '@/core/utils/date';
import { achievementId, achievementKey } from '@/features/achievements/achievementLogic';
import { isStreakThreshold, type Achievement } from '@/features/achievements/types';
import {
  habitNameKey,
  isHabitIcon,
  isHabitKind,
  isHabitTone,
  isIsoWeekday,
  normalizeHabitName,
} from '@/features/habits/habitValidation';
import {
  HABIT_NAME_MAX_LENGTH,
  HABIT_RELAPSE_NOTE_MAX_LENGTH,
  HABIT_TARGET_MAX,
  HABIT_UNIT_MAX_LENGTH,
  HABIT_WEEKLY_MAX,
  HABIT_WEEKLY_MIN,
  type Habit,
  type HabitEntry,
  type HabitFrequency,
  type HabitKind,
} from '@/features/habits/types';
import {
  isProfileAvatar,
  isProfileColor,
  normalizeProfileName,
  profileNameKey,
} from '@/features/profiles/profileValidation';
import {
  PROFILE_NAME_MAX_LENGTH,
  type Profile,
  type ProfileColorId,
} from '@/features/profiles/types';
import { isValidReminderTime } from '@/features/reminders/reminderLogic';
import type { ReminderSettings } from '@/features/reminders/types';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  MAX_BACKUP_ACHIEVEMENTS,
  MAX_BACKUP_ENTRIES,
  MAX_BACKUP_HABITS,
  MAX_BACKUP_PROFILES,
  MAX_BACKUP_REMINDERS,
  type HabitFlowBackup,
} from './types';

const MAX_ISSUES = 20;
const MAX_ID_LENGTH = 160;

export class BackupValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    const unique = Array.from(new Set(issues));
    const first = unique[0] ?? 'El archivo no es una copia válida de HabitFlow.';
    super(
      unique.length > 1
        ? `${first} (y ${unique.length - 1} ${unique.length === 2 ? 'problema más' : 'problemas más'})`
        : first,
    );
    this.name = 'BackupValidationError';
    this.issues = unique;
  }
}

function addIssue(issues: string[], message: string): void {
  if (issues.length < MAX_ISSUES) issues.push(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maxLength = MAX_ID_LENGTH): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= maxLength &&
    value.trim() === value
  );
}

function isNonEmptyText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength;
}

function isIsoTimestamp(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

function parseProfile(value: unknown, index: number, issues: string[]): Profile | null {
  const path = `profiles[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, `${path} no es un objeto válido.`);
    return null;
  }

  let valid = true;
  const fail = (message: string) => {
    addIssue(issues, `${path}.${message}`);
    valid = false;
  };

  if (!isNonEmptyString(value.id)) fail('id no es válido.');
  if (!isNonEmptyText(value.name, PROFILE_NAME_MAX_LENGTH)) {
    fail(`name debe ser un texto de hasta ${PROFILE_NAME_MAX_LENGTH} caracteres.`);
  } else if (normalizeProfileName(value.name) !== value.name) {
    fail('name no está normalizado.');
  }
  if (!isNonEmptyString(value.nameKey, PROFILE_NAME_MAX_LENGTH)) {
    fail('nameKey no es válido.');
  } else if (typeof value.name === 'string' && profileNameKey(value.name) !== value.nameKey) {
    fail('nameKey no coincide con el nombre.');
  }
  if (typeof value.avatar !== 'string' || !isProfileAvatar(value.avatar)) {
    fail('avatar no es válido.');
  }
  if (typeof value.color !== 'string' || !isProfileColor(value.color)) {
    fail('color no es válido.');
  }
  if (!isIsoTimestamp(value.createdAt)) fail('createdAt no es una fecha válida.');
  if (!isIsoTimestamp(value.updatedAt)) fail('updatedAt no es una fecha válida.');

  if (!valid) return null;
  return {
    id: value.id as string,
    name: value.name as string,
    nameKey: value.nameKey as string,
    avatar: value.avatar as string,
    color: value.color as ProfileColorId,
    createdAt: value.createdAt as string,
    updatedAt: value.updatedAt as string,
  };
}

function parseFrequency(
  value: unknown,
  kind: HabitKind,
  path: string,
  issues: string[],
): HabitFrequency | null {
  if (!isRecord(value)) {
    addIssue(issues, `${path}.frequency no es válida.`);
    return null;
  }

  if (kind === 'quit') {
    if (value.type !== 'daily') {
      addIssue(issues, `${path}.frequency debe ser diaria en un hábito a abandonar.`);
      return null;
    }
    return { type: 'daily' };
  }

  if (value.type === 'daily') return { type: 'daily' };

  if (value.type === 'weekly') {
    const times = value.timesPerWeek;
    if (
      typeof times !== 'number' ||
      !Number.isInteger(times) ||
      times < HABIT_WEEKLY_MIN ||
      times > HABIT_WEEKLY_MAX
    ) {
      addIssue(issues, `${path}.frequency.timesPerWeek no es válido.`);
      return null;
    }
    return { type: 'weekly', timesPerWeek: times };
  }

  if (value.type === 'weekdays') {
    const days = value.days;
    if (!Array.isArray(days) || days.length === 0 || !days.every(isIsoWeekday)) {
      addIssue(issues, `${path}.frequency.days no es válido.`);
      return null;
    }
    if (new Set(days).size !== days.length) {
      addIssue(issues, `${path}.frequency.days contiene días repetidos.`);
      return null;
    }
    return { type: 'weekdays', days: [...days] as IsoWeekday[] };
  }

  addIssue(issues, `${path}.frequency no es válida.`);
  return null;
}

function parseHabit(
  value: unknown,
  index: number,
  profileIds: ReadonlySet<string>,
  seenNames: Set<string>,
  issues: string[],
): Habit | null {
  const path = `habits[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, `${path} no es un objeto válido.`);
    return null;
  }

  let valid = true;
  const fail = (message: string) => {
    addIssue(issues, `${path}.${message}`);
    valid = false;
  };

  if (!isNonEmptyString(value.id)) fail('id no es válido.');
  if (!isNonEmptyString(value.profileId)) {
    fail('profileId no es válido.');
  } else if (!profileIds.has(value.profileId)) {
    fail('profileId no corresponde a ningún perfil de la copia.');
  }

  if (!isNonEmptyText(value.name, HABIT_NAME_MAX_LENGTH)) {
    fail(`name debe ser un texto de hasta ${HABIT_NAME_MAX_LENGTH} caracteres.`);
  } else if (normalizeHabitName(value.name) !== value.name) {
    fail('name no está normalizado.');
  }
  if (!isNonEmptyString(value.nameKey, HABIT_NAME_MAX_LENGTH)) {
    fail('nameKey no es válido.');
  } else if (typeof value.name === 'string' && habitNameKey(value.name) !== value.nameKey) {
    fail('nameKey no coincide con el nombre.');
  }

  if (typeof value.profileId === 'string' && typeof value.nameKey === 'string') {
    const nameKey = `${value.profileId}:${value.nameKey}`;
    if (seenNames.has(nameKey)) {
      fail('el nombre del hábito está repetido en el perfil.');
    } else {
      seenNames.add(nameKey);
    }
  }

  if (!isHabitKind(value.kind)) fail('kind no es válido.');
  if (!isHabitIcon(value.icon)) fail('icon no es válido.');
  if (!isHabitTone(value.tone)) fail('tone no es válido.');

  const kind = isHabitKind(value.kind) ? value.kind : null;
  const frequency = kind
    ? parseFrequency(value.frequency, kind, path, issues)
    : null;
  if (!frequency) valid = false;

  let target: Habit['target'] = null;
  if (kind === 'quit') {
    if (value.target !== null) fail('target debe ser null en un hábito a abandonar.');
  } else if (kind === 'build') {
    if (!isRecord(value.target)) {
      fail('target no es válido.');
    } else {
      const quantity = value.target.quantity;
      const unit = value.target.unit;
      if (
        typeof quantity !== 'number' ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > HABIT_TARGET_MAX
      ) {
        fail('target.quantity no es válido.');
      }
      if (!isNonEmptyString(unit, HABIT_UNIT_MAX_LENGTH)) {
        fail('target.unit no es válido.');
      }
      if (
        typeof quantity === 'number' &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        quantity <= HABIT_TARGET_MAX &&
        typeof unit === 'string' &&
        unit.length > 0 &&
        unit.length <= HABIT_UNIT_MAX_LENGTH &&
        unit.trim() === unit
      ) {
        target = { quantity, unit };
      }
    }
  }

  const status = value.status;
  if (status !== 'active' && status !== 'archived') {
    fail('status no es válido.');
  } else if (status === 'archived') {
    if (!isIsoTimestamp(value.archivedAt)) {
      fail('archivedAt debe ser una fecha válida en un hábito archivado.');
    }
  } else if (value.archivedAt !== null) {
    fail('archivedAt debe ser null en un hábito activo.');
  }

  if (!isIsoTimestamp(value.createdAt)) fail('createdAt no es una fecha válida.');
  if (!isIsoTimestamp(value.updatedAt)) fail('updatedAt no es una fecha válida.');

  if (!valid || !kind || !frequency) return null;
  return {
    id: value.id as string,
    profileId: value.profileId as string,
    name: value.name as string,
    nameKey: value.nameKey as string,
    kind,
    icon: value.icon as Habit['icon'],
    tone: value.tone as Habit['tone'],
    frequency,
    target,
    status: status as Habit['status'],
    archivedAt: value.archivedAt as string | null,
    createdAt: value.createdAt as string,
    updatedAt: value.updatedAt as string,
  };
}

function parseEntry(
  value: unknown,
  index: number,
  habitsById: ReadonlyMap<string, Habit>,
  seenIds: Set<string>,
  issues: string[],
): HabitEntry | null {
  const path = `entries[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, `${path} no es un objeto válido.`);
    return null;
  }

  let valid = true;
  const fail = (message: string) => {
    addIssue(issues, `${path}.${message}`);
    valid = false;
  };

  if (!isNonEmptyString(value.id)) fail('id no es válido.');
  if (!isNonEmptyString(value.profileId)) fail('profileId no es válido.');
  if (!isNonEmptyString(value.habitId)) {
    fail('habitId no es válido.');
  }

  const habit = typeof value.habitId === 'string' ? habitsById.get(value.habitId) : undefined;
  if (typeof value.habitId === 'string' && !habit) {
    fail('habitId no corresponde a ningún hábito de la copia.');
  }
  if (habit && typeof value.profileId === 'string' && value.profileId !== habit.profileId) {
    fail('profileId no coincide con el del hábito.');
  }

  if (typeof value.date !== 'string' || !isValidDateKey(value.date)) {
    fail('date no es una fecha válida.');
  }
  if (
    typeof value.id === 'string' &&
    typeof value.habitId === 'string' &&
    typeof value.date === 'string' &&
    value.id !== `${value.habitId}:${value.date}`
  ) {
    fail('id no coincide con habitId y date.');
  }
  if (typeof value.id === 'string') {
    if (seenIds.has(value.id)) fail('id repetido.');
    else seenIds.add(value.id);
  }

  if (value.status !== 'completed' && value.status !== 'relapse') {
    fail('status no es válido.');
  }
  if (typeof value.count !== 'number' || !Number.isInteger(value.count) || value.count < 0) {
    fail('count no es válido.');
  }
  if (value.note !== null && typeof value.note !== 'string') {
    fail('note debe ser null o un texto.');
  }

  if (habit && value.status === 'completed') {
    const expectedCount =
      habit.kind === 'build' ? (habit.target?.quantity ?? 1) : 1;
    if (value.count !== expectedCount) {
      fail('count no coincide con el objetivo del hábito.');
    }
    if (value.note !== null) fail('note debe ser null en un registro completado.');
  } else if (habit && value.status === 'relapse') {
    if (habit.kind !== 'quit') {
      fail('solo los hábitos a abandonar pueden tener recaídas.');
    }
    if (value.count !== 0) fail('count debe ser 0 en una recaída.');
    if (
      typeof value.note === 'string' &&
      value.note.length > HABIT_RELAPSE_NOTE_MAX_LENGTH
    ) {
      fail(`note no puede superar los ${HABIT_RELAPSE_NOTE_MAX_LENGTH} caracteres.`);
    }
  }

  if (!isIsoTimestamp(value.createdAt)) fail('createdAt no es una fecha válida.');
  if (!isIsoTimestamp(value.updatedAt)) fail('updatedAt no es una fecha válida.');

  if (!valid) return null;
  return {
    id: value.id as string,
    profileId: value.profileId as string,
    habitId: value.habitId as string,
    date: value.date as string,
    status: value.status as HabitEntry['status'],
    count: value.count as number,
    note: value.note as string | null,
    createdAt: value.createdAt as string,
    updatedAt: value.updatedAt as string,
  };
}

function parseAchievement(
  value: unknown,
  index: number,
  habitsById: ReadonlyMap<string, Habit>,
  seenIds: Set<string>,
  issues: string[],
): Achievement | null {
  const path = `achievements[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, `${path} no es un objeto válido.`);
    return null;
  }

  let valid = true;
  const fail = (message: string) => {
    addIssue(issues, `${path}.${message}`);
    valid = false;
  };

  if (!isNonEmptyString(value.id)) fail('id no es válido.');
  if (!isNonEmptyString(value.profileId)) fail('profileId no es válido.');
  if (!isNonEmptyString(value.habitId)) fail('habitId no es válido.');

  const habit = typeof value.habitId === 'string' ? habitsById.get(value.habitId) : undefined;
  if (typeof value.habitId === 'string' && !habit) {
    fail('habitId no corresponde a ningún hábito de la copia.');
  }
  if (habit && typeof value.profileId === 'string' && value.profileId !== habit.profileId) {
    fail('profileId no coincide con el del hábito.');
  }

  if (!isStreakThreshold(value.thresholdDays)) {
    fail('thresholdDays no es válido.');
  } else {
    if (value.key !== achievementKey(value.thresholdDays)) {
      fail('key no coincide con thresholdDays.');
    }
    if (
      typeof value.profileId === 'string' &&
      typeof value.habitId === 'string' &&
      value.id !== achievementId(value.profileId, value.habitId, value.thresholdDays)
    ) {
      fail('id no coincide con el perfil, el hábito y el umbral.');
    }
  }

  if (!isNonEmptyString(value.key)) fail('key no es válido.');
  if (!isIsoTimestamp(value.unlockedAt)) fail('unlockedAt no es una fecha válida.');

  if (typeof value.id === 'string') {
    if (seenIds.has(value.id)) fail('id repetido.');
    else seenIds.add(value.id);
  }

  if (!valid || !isStreakThreshold(value.thresholdDays)) return null;
  return {
    id: value.id as string,
    profileId: value.profileId as string,
    habitId: value.habitId as string,
    key: value.key as string,
    thresholdDays: value.thresholdDays,
    unlockedAt: value.unlockedAt as string,
  };
}

function parseReminder(
  value: unknown,
  index: number,
  profileIds: ReadonlySet<string>,
  seenProfiles: Set<string>,
  issues: string[],
): ReminderSettings | null {
  const path = `reminders[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, `${path} no es un objeto válido.`);
    return null;
  }

  let valid = true;
  const fail = (message: string) => {
    addIssue(issues, `${path}.${message}`);
    valid = false;
  };

  if (!isNonEmptyString(value.profileId)) {
    fail('profileId no es válido.');
  } else {
    if (!profileIds.has(value.profileId)) {
      fail('profileId no corresponde a ningún perfil de la copia.');
    }
    if (seenProfiles.has(value.profileId)) {
      fail('profileId repetido.');
    } else {
      seenProfiles.add(value.profileId);
    }
  }

  if (typeof value.enabled !== 'boolean') fail('enabled debe ser booleano.');
  if (!isValidReminderTime(value.time)) fail('time debe tener formato HH:MM.');
  if (
    value.lastNotifiedDate !== null &&
    (typeof value.lastNotifiedDate !== 'string' || !isValidDateKey(value.lastNotifiedDate))
  ) {
    fail('lastNotifiedDate no es una fecha válida.');
  }
  if (!isIsoTimestamp(value.updatedAt)) fail('updatedAt no es una fecha válida.');

  if (!valid) return null;
  return {
    profileId: value.profileId as string,
    enabled: value.enabled as boolean,
    time: value.time as string,
    lastNotifiedDate: value.lastNotifiedDate as string | null,
    updatedAt: value.updatedAt as string,
  };
}

function readArrayField(
  value: Record<string, unknown>,
  field: string,
  maxLength: number,
  issues: string[],
): unknown[] {
  const raw = value[field];
  if (!Array.isArray(raw)) {
    addIssue(issues, `El campo «${field}» debe ser una lista.`);
    return [];
  }
  if (raw.length > maxLength) {
    addIssue(issues, `El campo «${field}» supera el máximo permitido (${maxLength}).`);
    return [];
  }
  return raw;
}

/** Valida de forma estricta una copia de seguridad antes de importarla. */
export function validateBackup(value: unknown): HabitFlowBackup {
  if (!isRecord(value)) {
    throw new BackupValidationError([
      'El archivo no contiene un objeto de copia de seguridad válido.',
    ]);
  }

  const issues: string[] = [];
  if (value.format !== BACKUP_FORMAT) {
    addIssue(issues, 'El archivo no es una copia de seguridad de HabitFlow.');
  }
  if (value.version !== BACKUP_VERSION) {
    addIssue(
      issues,
      `La versión de la copia no es compatible (se esperaba la versión ${BACKUP_VERSION}).`,
    );
  }
  if (!isIsoTimestamp(value.exportedAt)) {
    addIssue(issues, 'La fecha de exportación no es válida.');
  }

  const rawProfiles = readArrayField(value, 'profiles', MAX_BACKUP_PROFILES, issues);
  const rawHabits = readArrayField(value, 'habits', MAX_BACKUP_HABITS, issues);
  const rawEntries = readArrayField(value, 'entries', MAX_BACKUP_ENTRIES, issues);
  const rawAchievements = readArrayField(
    value,
    'achievements',
    MAX_BACKUP_ACHIEVEMENTS,
    issues,
  );
  const rawReminders = readArrayField(value, 'reminders', MAX_BACKUP_REMINDERS, issues);

  const profiles: Profile[] = [];
  const profileIds = new Set<string>();
  const seenProfileNames = new Set<string>();
  rawProfiles.forEach((raw, index) => {
    const profile = parseProfile(raw, index, issues);
    if (!profile) return;
    if (profileIds.has(profile.id)) {
      addIssue(issues, `profiles[${index}].id está repetido.`);
      return;
    }
    if (seenProfileNames.has(profile.nameKey)) {
      addIssue(issues, `profiles[${index}].name está repetido.`);
      return;
    }
    profileIds.add(profile.id);
    seenProfileNames.add(profile.nameKey);
    profiles.push(profile);
  });

  const habits: Habit[] = [];
  const habitsById = new Map<string, Habit>();
  const seenHabitNames = new Set<string>();
  rawHabits.forEach((raw, index) => {
    const habit = parseHabit(raw, index, profileIds, seenHabitNames, issues);
    if (!habit) return;
    if (habitsById.has(habit.id)) {
      addIssue(issues, `habits[${index}].id está repetido.`);
      return;
    }
    habitsById.set(habit.id, habit);
    habits.push(habit);
  });

  const entries: HabitEntry[] = [];
  const seenEntryIds = new Set<string>();
  rawEntries.forEach((raw, index) => {
    const entry = parseEntry(raw, index, habitsById, seenEntryIds, issues);
    if (entry) entries.push(entry);
  });

  const achievements: Achievement[] = [];
  const seenAchievementIds = new Set<string>();
  rawAchievements.forEach((raw, index) => {
    const achievement = parseAchievement(
      raw,
      index,
      habitsById,
      seenAchievementIds,
      issues,
    );
    if (achievement) achievements.push(achievement);
  });

  const reminders: ReminderSettings[] = [];
  const seenReminderProfiles = new Set<string>();
  rawReminders.forEach((raw, index) => {
    const reminder = parseReminder(raw, index, profileIds, seenReminderProfiles, issues);
    if (reminder) reminders.push(reminder);
  });

  if (issues.length > 0) {
    throw new BackupValidationError(issues);
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: value.exportedAt as string,
    profiles,
    habits,
    entries,
    achievements,
    reminders,
  };
}

/** Convierte el texto de un archivo JSON en una copia validada. */
export function parseBackupText(text: string): HabitFlowBackup {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new BackupValidationError(['El archivo está vacío.']);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupValidationError(['El archivo no contiene un JSON válido.']);
  }
  return validateBackup(parsed);
}
