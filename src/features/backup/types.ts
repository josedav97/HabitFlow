import type { Achievement } from '@/features/achievements/types';
import type { Habit, HabitEntry } from '@/features/habits/types';
import type { Profile } from '@/features/profiles/types';
import type { ReminderSettings } from '@/features/reminders/types';

export const BACKUP_FORMAT = 'habiflow-backup';
export const BACKUP_VERSION = 1;

/** Límites para rechazar archivos desproporcionados antes de tocar la base. */
export const MAX_BACKUP_PROFILES = 50;
export const MAX_BACKUP_HABITS = 1000;
export const MAX_BACKUP_ENTRIES = 100_000;
export const MAX_BACKUP_ACHIEVEMENTS = 10_000;
export const MAX_BACKUP_REMINDERS = 50;
export const MAX_BACKUP_FILE_BYTES = 10 * 1024 * 1024;

export interface HabitFlowBackup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  /** Momento ISO en que se generó la copia. */
  exportedAt: string;
  profiles: Profile[];
  habits: Habit[];
  entries: HabitEntry[];
  achievements: Achievement[];
  reminders: ReminderSettings[];
}

export interface BackupSummary {
  profiles: number;
  habits: number;
  entries: number;
  achievements: number;
  reminders: number;
}

export function summarizeBackup(backup: HabitFlowBackup): BackupSummary {
  return {
    profiles: backup.profiles.length,
    habits: backup.habits.length,
    entries: backup.entries.length,
    achievements: backup.achievements.length,
    reminders: backup.reminders.length,
  };
}
