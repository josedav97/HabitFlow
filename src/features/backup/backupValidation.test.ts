import { describe, expect, it } from 'vitest';
import { achievementId, achievementKey } from '@/features/achievements/achievementLogic';
import type { Achievement } from '@/features/achievements/types';
import type { Habit, HabitEntry } from '@/features/habits/types';
import type { Profile } from '@/features/profiles/types';
import type { ReminderSettings } from '@/features/reminders/types';
import {
  BackupValidationError,
  parseBackupText,
  validateBackup,
} from './backupValidation';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  MAX_BACKUP_PROFILES,
  type HabitFlowBackup,
} from './types';

const CREATED = '2026-12-01T10:00:00.000Z';
const PROFILE: Profile = {
  id: 'p1',
  name: 'Ana',
  nameKey: 'ana',
  avatar: '🌱',
  color: 'violet',
  createdAt: CREATED,
  updatedAt: CREATED,
};

const HABIT: Habit = {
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
  createdAt: CREATED,
  updatedAt: CREATED,
};

const QUIT: Habit = {
  id: 'h2',
  profileId: 'p1',
  name: 'Dejar de fumar',
  nameKey: 'dejar de fumar',
  kind: 'quit',
  icon: 'smoke',
  tone: 'slate',
  frequency: { type: 'daily' },
  target: null,
  status: 'active',
  archivedAt: null,
  createdAt: CREATED,
  updatedAt: CREATED,
};

const ENTRY: HabitEntry = {
  id: 'h1:2026-12-20',
  profileId: 'p1',
  habitId: 'h1',
  date: '2026-12-20',
  status: 'completed',
  count: 20,
  note: null,
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

const RELAPSE: HabitEntry = {
  id: 'h2:2026-12-20',
  profileId: 'p1',
  habitId: 'h2',
  date: '2026-12-20',
  status: 'relapse',
  count: 0,
  note: 'Día complicado',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

const ACHIEVEMENT: Achievement = {
  id: achievementId('p1', 'h1', 3),
  profileId: 'p1',
  habitId: 'h1',
  key: achievementKey(3),
  thresholdDays: 3,
  unlockedAt: '2026-12-20T10:00:00.000Z',
};

const REMINDER: ReminderSettings = {
  profileId: 'p1',
  enabled: true,
  time: '20:00',
  lastNotifiedDate: null,
  updatedAt: CREATED,
};

function validBackup(): HabitFlowBackup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: '2026-12-21T10:00:00.000Z',
    profiles: [PROFILE],
    habits: [HABIT, QUIT],
    entries: [ENTRY, RELAPSE],
    achievements: [ACHIEVEMENT],
    reminders: [REMINDER],
  };
}

function clone(): HabitFlowBackup {
  return JSON.parse(JSON.stringify(validBackup())) as HabitFlowBackup;
}

function expectInvalid(value: unknown, fragment?: string): BackupValidationError {
  try {
    validateBackup(value);
  } catch (error) {
    expect(error).toBeInstanceOf(BackupValidationError);
    const validationError = error as BackupValidationError;
    expect(validationError.issues.length).toBeGreaterThan(0);
    if (fragment) expect(validationError.message).toContain(fragment);
    return validationError;
  }
  throw new Error('Se esperaba un BackupValidationError');
}

describe('validación de copias de seguridad', () => {
  it('acepta una copia completa y devuelve los datos tipados', () => {
    const backup = validBackup();
    expect(validateBackup(backup)).toEqual(backup);
    expect(parseBackupText(JSON.stringify(backup))).toEqual(backup);
  });

  it('rechaza archivos vacíos, JSON roto y estructuras que no son copias', () => {
    expect(() => parseBackupText('')).toThrow(BackupValidationError);
    expect(() => parseBackupText('   ')).toThrow('vacío');
    expect(() => parseBackupText('{no es json')).toThrow('JSON válido');
    expectInvalid(null, 'objeto');
    expectInvalid([], 'objeto');
    expectInvalid({ ...validBackup(), format: 'otra-app' }, 'HabitFlow');
    expectInvalid({ ...validBackup(), version: 2 }, 'versión');
    expectInvalid({ ...validBackup(), exportedAt: 'ayer' }, 'exportación');
    expectInvalid({ ...validBackup(), profiles: 'no-es-lista' }, 'profiles');
    expectInvalid({ ...validBackup(), entries: undefined }, 'entries');
  });

  it('valida perfiles: normalización, opciones, fechas y duplicados', () => {
    const badName = clone();
    badName.profiles[0].name = ' Ana ';
    expectInvalid(badName, 'name no está normalizado');

    const badKey = clone();
    badKey.profiles[0].nameKey = 'otra';
    expectInvalid(badKey, 'nameKey no coincide');

    const badAvatar = clone();
    (badAvatar.profiles[0] as { avatar: string }).avatar = 'no-existe';
    expectInvalid(badAvatar, 'avatar');

    const badColor = clone();
    (badColor.profiles[0] as { color: string }).color = 'neon';
    expectInvalid(badColor, 'color');

    const badDate = clone();
    badDate.profiles[0].createdAt = '2026-99-99T10:00:00.000Z';
    expectInvalid(badDate, 'createdAt');

    const duplicateId = clone();
    duplicateId.profiles.push({ ...PROFILE, name: 'Luis', nameKey: 'luis' });
    expectInvalid(duplicateId, 'id está repetido');

    const duplicateName = clone();
    duplicateName.profiles.push({ ...PROFILE, id: 'p2' });
    expectInvalid(duplicateName, 'name está repetido');
  });

  it('rechaza copias con demasiados perfiles', () => {
    const backup = clone();
    backup.profiles = Array.from({ length: MAX_BACKUP_PROFILES + 1 }, (_, index) => ({
      ...PROFILE,
      id: `p${index}`,
      name: `Perfil ${index}`,
      nameKey: `perfil ${index}`,
    }));
    expectInvalid(backup, 'máximo permitido');
  });

  it('valida hábitos: referencias, frecuencias, objetivos, archivo y duplicados', () => {
    const unknownProfile = clone();
    unknownProfile.habits[0].profileId = 'p2';
    expectInvalid(unknownProfile, 'profileId');

    const duplicateName = clone();
    duplicateName.habits[1].name = 'Leer';
    duplicateName.habits[1].nameKey = 'leer';
    expectInvalid(duplicateName, 'nombre del hábito está repetido');

    const badFrequency = clone();
    badFrequency.habits[0].frequency = { type: 'weekdays', days: [] };
    expectInvalid(badFrequency, 'frequency');

    const badWeekly = clone();
    badWeekly.habits[0].frequency = { type: 'weekly', timesPerWeek: 8 };
    expectInvalid(badWeekly, 'timesPerWeek');

    const quitWeekly = clone();
    quitWeekly.habits[1].frequency = { type: 'weekly', timesPerWeek: 3 };
    expectInvalid(quitWeekly, 'diaria');

    const badTarget = clone();
    badTarget.habits[0].target = { quantity: 0, unit: 'páginas' };
    expectInvalid(badTarget, 'target.quantity');

    const badUnit = clone();
    badUnit.habits[0].target = { quantity: 20, unit: ' ' };
    expectInvalid(badUnit, 'target.unit');

    const quitWithTarget = clone();
    quitWithTarget.habits[1].target = { quantity: 1, unit: 'vez' };
    expectInvalid(quitWithTarget, 'target debe ser null');

    const badIcon = clone();
    (badIcon.habits[0] as { icon: string }).icon = 'cohete';
    expectInvalid(badIcon, 'icon');

    const badStatus = clone();
    (badStatus.habits[0] as { status: string }).status = 'pausado';
    expectInvalid(badStatus, 'status');

    const archivedWithoutDate = clone();
    archivedWithoutDate.habits[0].status = 'archived';
    archivedWithoutDate.habits[0].archivedAt = null;
    expectInvalid(archivedWithoutDate, 'archivedAt');

    const activeWithDate = clone();
    activeWithDate.habits[0].archivedAt = CREATED;
    expectInvalid(activeWithDate, 'archivedAt debe ser null');

    const duplicateHabitId = clone();
    duplicateHabitId.habits[1].id = 'h1';
    expectInvalid(duplicateHabitId, 'id está repetido');
  });

  it('valida registros: referencias, identificadores, fechas, estados y notas', () => {
    const unknownHabit = clone();
    unknownHabit.entries[0].habitId = 'h9';
    expectInvalid(unknownHabit, 'habitId');

    const wrongProfile = clone();
    wrongProfile.entries[0].profileId = 'p2';
    expectInvalid(wrongProfile, 'profileId no coincide');

    const badId = clone();
    badId.entries[0].id = 'otro-id';
    expectInvalid(badId, 'id no coincide');

    const badDate = clone();
    badDate.entries[0].date = '2026-02-30';
    expectInvalid(badDate, 'date');

    const badCount = clone();
    badCount.entries[0].count = 5;
    expectInvalid(badCount, 'count no coincide');

    const completedWithNote = clone();
    completedWithNote.entries[0].note = 'nota';
    expectInvalid(completedWithNote, 'note debe ser null');

    const relapseOnBuild = clone();
    relapseOnBuild.entries[0].status = 'relapse';
    relapseOnBuild.entries[0].count = 0;
    expectInvalid(relapseOnBuild, 'solo los hábitos a abandonar');

    const relapseCount = clone();
    relapseCount.entries[1].count = 1;
    expectInvalid(relapseCount, 'count debe ser 0');

    const longNote = clone();
    longNote.entries[1].note = 'a'.repeat(281);
    expectInvalid(longNote, '280');

    const duplicateEntry = clone();
    duplicateEntry.entries.push({ ...ENTRY });
    expectInvalid(duplicateEntry, 'id repetido');
  });

  it('valida logros: hábito, clave, identificador, umbral y duplicados', () => {
    const unknownHabit = clone();
    unknownHabit.achievements[0].habitId = 'h9';
    expectInvalid(unknownHabit, 'habitId');

    const badKey = clone();
    badKey.achievements[0].key = 'streak:7';
    expectInvalid(badKey, 'key no coincide');

    const badId = clone();
    badId.achievements[0].id = 'logro-raro';
    expectInvalid(badId, 'id no coincide');

    const badThreshold = clone();
    (badThreshold.achievements[0] as { thresholdDays: number }).thresholdDays = 4;
    expectInvalid(badThreshold, 'thresholdDays');

    const duplicateAchievement = clone();
    duplicateAchievement.achievements.push({ ...ACHIEVEMENT });
    expectInvalid(duplicateAchievement, 'id repetido');
  });

  it('valida recordatorios: perfil, hora, estado y fecha', () => {
    const unknownProfile = clone();
    unknownProfile.reminders[0].profileId = 'p2';
    expectInvalid(unknownProfile, 'profileId');

    const duplicateReminder = clone();
    duplicateReminder.reminders.push({ ...REMINDER });
    expectInvalid(duplicateReminder, 'profileId repetido');

    const badTime = clone();
    badTime.reminders[0].time = '25:00';
    expectInvalid(badTime, 'HH:MM');

    const badEnabled = clone();
    (badEnabled.reminders[0] as { enabled: unknown }).enabled = 'sí';
    expectInvalid(badEnabled, 'enabled');

    const badDate = clone();
    badDate.reminders[0].lastNotifiedDate = '2026-02-31';
    expectInvalid(badDate, 'lastNotifiedDate');
  });
});
