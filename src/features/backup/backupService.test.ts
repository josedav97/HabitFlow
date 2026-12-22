import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getAllRecords, resetDatabase } from '@/core/db/database';
import { insertAchievements } from '@/features/achievements/achievementRepository';
import { achievementId, achievementKey } from '@/features/achievements/achievementLogic';
import type { Achievement } from '@/features/achievements/types';
import {
  completeHabit,
  createHabit,
  recordRelapse,
} from '@/features/habits/habitService';
import type { HabitEntry, HabitInput } from '@/features/habits/types';
import { createProfile, deleteProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';
import { getReminderSettings, saveReminderSettings } from '@/features/reminders/reminderService';
import type { ReminderSettings } from '@/features/reminders/types';
import { BackupValidationError } from './backupValidation';
import {
  backupFileName,
  exportBackup,
  importBackup,
  serializeBackup,
} from './backupService';
import { parseBackupText } from './backupValidation';
import { BACKUP_FORMAT, BACKUP_VERSION } from './types';

const LEER: HabitInput = {
  name: 'Leer',
  kind: 'build',
  icon: 'book',
  tone: 'blue',
  frequency: { type: 'daily' },
  target: { quantity: 20, unit: 'páginas' },
};

const FUMAR: HabitInput = {
  name: 'Dejar de fumar',
  kind: 'quit',
  icon: 'smoke',
  tone: 'slate',
  frequency: { type: 'daily' },
  target: null,
};

describe('servicio de copias de seguridad', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('exporta todos los perfiles y datos de dominio ordenados', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    const leer = await createHabit(ana.id, LEER);
    const fumar = await createHabit(ana.id, FUMAR);
    await completeHabit(leer.id, '2026-12-20');
    await recordRelapse(fumar.id, '2026-12-20', 'Día complicado');
    const achievement: Achievement = {
      id: achievementId(ana.id, leer.id, 3),
      profileId: ana.id,
      habitId: leer.id,
      key: achievementKey(3),
      thresholdDays: 3,
      unlockedAt: '2026-12-20T10:00:00.000Z',
    };
    await insertAchievements([achievement]);
    await saveReminderSettings(ana.id, { enabled: true, time: '20:00' });
    await saveReminderSettings(luis.id, { enabled: false, time: '08:30' });

    const backup = await exportBackup();

    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.version).toBe(BACKUP_VERSION);
    expect(new Date(backup.exportedAt).toISOString()).toBe(backup.exportedAt);
    expect(backup.profiles.map((profile) => profile.name)).toEqual(['Ana', 'Luis']);
    expect(backup.habits).toHaveLength(2);
    expect(backup.entries).toHaveLength(2);
    expect(backup.entries.map((entry) => entry.status).sort()).toEqual([
      'completed',
      'relapse',
    ]);
    expect(backup.achievements).toEqual([achievement]);
    expect(backup.reminders).toHaveLength(2);
    expect(backup.reminders.find((item) => item.profileId === ana.id)).toMatchObject({
      enabled: true,
      time: '20:00',
    });
    expect(() => parseBackupText(serializeBackup(backup))).not.toThrow();
  });

  it('importa una copia sustituyendo los datos actuales en una transacción', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const leer = await createHabit(ana.id, LEER);
    await completeHabit(leer.id, '2026-12-20');
    await saveReminderSettings(ana.id, { enabled: true, time: '07:00' });
    const backup = await exportBackup();

    // Cambiamos por completo los datos locales antes de restaurar la copia.
    await deleteProfile(ana.id);
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    await createHabit(luis.id, FUMAR);
    expect(await getAllRecords('habits')).toHaveLength(1);

    const summary = await importBackup(parseBackupText(serializeBackup(backup)));

    expect(summary).toEqual({
      profiles: 1,
      habits: 1,
      entries: 1,
      achievements: 0,
      reminders: 1,
    });
    const profiles = await getAllRecords<Profile>('profiles');
    expect(profiles.map((profile) => profile.id)).toEqual([ana.id]);
    const entries = await getAllRecords<HabitEntry>('entries');
    expect(entries).toEqual([
      expect.objectContaining({
        habitId: leer.id,
        date: '2026-12-20',
        status: 'completed',
      }),
    ]);
    expect(await getReminderSettings(ana.id)).toMatchObject({
      enabled: true,
      time: '07:00',
    });
    expect(await getAllRecords<ReminderSettings>('reminders')).toHaveLength(1);
  });

  it('no modifica los datos si la copia no es válida', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const leer = await createHabit(ana.id, LEER);
    const backup = await exportBackup();
    const invalid = JSON.parse(serializeBackup(backup)) as Record<string, unknown>;
    const habits = invalid.habits as Array<Record<string, unknown>>;
    habits[0].profileId = 'perfil-inexistente';

    await expect(importBackup(invalid)).rejects.toBeInstanceOf(BackupValidationError);

    expect(await getAllRecords<Profile>('profiles')).toHaveLength(1);
    expect(await getAllRecords('habits')).toEqual([leer]);
  });

  it('genera un nombre de archivo con la fecha local', () => {
    expect(backupFileName(new Date(2026, 11, 22, 10, 0, 0))).toBe(
      'habiflow-copia-2026-12-22.json',
    );
  });
});
