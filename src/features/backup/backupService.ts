import { getAllRecords, requestToPromise, withTransaction } from '@/core/db/database';
import { isStoredAchievement } from '@/features/achievements/achievementLogic';
import type { Achievement } from '@/features/achievements/types';
import { isStoredEntry, isStoredHabit } from '@/features/habits/habitValidation';
import type { Profile } from '@/features/profiles/types';
import { sanitizeReminderRecord } from '@/features/reminders/reminderLogic';
import type { ReminderSettings } from '@/features/reminders/types';
import { validateBackup } from './backupValidation';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  summarizeBackup,
  type BackupSummary,
  type HabitFlowBackup,
} from './types';

/** Genera una copia completa y ordenada de todos los datos locales. */
export async function exportBackup(): Promise<HabitFlowBackup> {
  const [rawProfiles, rawHabits, rawEntries, rawAchievements, rawReminders] =
    await Promise.all([
      getAllRecords<Profile>('profiles'),
      getAllRecords<unknown>('habits'),
      getAllRecords<unknown>('entries'),
      getAllRecords<unknown>('achievements'),
      getAllRecords<unknown>('reminders'),
    ]);

  const profiles = [...rawProfiles].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name, 'es'),
  );
  const profileIds = new Set(profiles.map((profile) => profile.id));

  const habits = rawHabits
    .filter(isStoredHabit)
    .filter((habit) => profileIds.has(habit.profileId))
    .sort(
      (a, b) =>
        a.profileId.localeCompare(b.profileId) ||
        a.createdAt.localeCompare(b.createdAt) ||
        a.name.localeCompare(b.name, 'es'),
    );
  const habitIds = new Set(habits.map((habit) => habit.id));

  const entries = rawEntries
    .filter(isStoredEntry)
    .filter((entry) => profileIds.has(entry.profileId) && habitIds.has(entry.habitId))
    .sort(
      (a, b) =>
        a.profileId.localeCompare(b.profileId) ||
        a.date.localeCompare(b.date) ||
        a.habitId.localeCompare(b.habitId),
    );

  const achievements = rawAchievements
    .filter(isStoredAchievement)
    .filter(
      (achievement) =>
        profileIds.has(achievement.profileId) && habitIds.has(achievement.habitId),
    )
    .sort(
      (a, b) =>
        a.profileId.localeCompare(b.profileId) ||
        a.unlockedAt.localeCompare(b.unlockedAt) ||
        a.id.localeCompare(b.id),
    );

  const reminders: ReminderSettings[] = [];
  for (const raw of rawReminders) {
    if (typeof raw !== 'object' || raw === null) continue;
    const profileId = (raw as { profileId?: unknown }).profileId;
    if (typeof profileId !== 'string' || !profileIds.has(profileId)) continue;
    reminders.push(sanitizeReminderRecord(raw, profileId));
  }
  reminders.sort((a, b) => a.profileId.localeCompare(b.profileId));

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profiles,
    habits,
    entries,
    achievements,
    reminders,
  };
}

export function serializeBackup(backup: HabitFlowBackup): string {
  return JSON.stringify(backup, null, 2);
}

/**
 * Valida la copia y sustituye todos los datos locales en una única
 * transacción. Si algo falla, la transacción se cancela y los datos actuales
 * permanecen intactos.
 */
export async function importBackup(raw: unknown): Promise<BackupSummary> {
  const backup = validateBackup(raw);
  const stores = ['profiles', 'habits', 'entries', 'achievements', 'reminders'] as const;

  await withTransaction([...stores], 'readwrite', async (transaction) => {
    for (const storeName of stores) {
      await requestToPromise(transaction.objectStore(storeName).clear());
    }

    await Promise.all([
      ...backup.profiles.map((profile) =>
        requestToPromise(transaction.objectStore('profiles').put(profile)),
      ),
      ...backup.habits.map((habit) =>
        requestToPromise(transaction.objectStore('habits').put(habit)),
      ),
      ...backup.entries.map((entry) =>
        requestToPromise(transaction.objectStore('entries').put(entry)),
      ),
      ...backup.achievements.map((achievement: Achievement) =>
        requestToPromise(transaction.objectStore('achievements').put(achievement)),
      ),
      ...backup.reminders.map((reminder: ReminderSettings) =>
        requestToPromise(transaction.objectStore('reminders').put(reminder)),
      ),
    ]);
  });

  return summarizeBackup(backup);
}

export function backupFileName(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `habiflow-copia-${year}-${month}-${day}.json`;
}

/** Descarga la copia como archivo JSON en el navegador. */
export function downloadBackupFile(backup: HabitFlowBackup): void {
  const blob = new Blob([serializeBackup(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = backupFileName();
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
