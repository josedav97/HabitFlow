import { isValidDateKey } from '@/core/utils/date';
import { selectProfileById } from '@/features/profiles/profileRepository';
import {
  createDefaultReminder,
  isValidReminderTime,
  sanitizeReminderRecord,
} from './reminderLogic';
import { selectReminderByProfile, upsertReminder } from './reminderRepository';
import type { ReminderInput, ReminderSettings } from './types';

export class ReminderServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReminderServiceError';
  }
}

export async function getReminderSettings(profileId: string): Promise<ReminderSettings> {
  return (await selectReminderByProfile(profileId)) ?? createDefaultReminder(profileId);
}

export async function saveReminderSettings(
  profileId: string,
  input: ReminderInput,
): Promise<ReminderSettings> {
  if (!isValidReminderTime(input.time)) {
    throw new ReminderServiceError('La hora del recordatorio no es válida.');
  }

  const profile = await selectProfileById(profileId);
  if (!profile) {
    throw new ReminderServiceError('El perfil activo ya no existe.');
  }

  const existing = await selectReminderByProfile(profileId);
  const reminder: ReminderSettings = {
    profileId,
    enabled: input.enabled === true,
    time: input.time,
    lastNotifiedDate: existing?.lastNotifiedDate ?? null,
    updatedAt: new Date().toISOString(),
  };
  await upsertReminder(reminder);
  return reminder;
}

export async function markReminderNotified(
  profileId: string,
  dateKey: string,
): Promise<ReminderSettings> {
  if (!isValidDateKey(dateKey)) {
    throw new ReminderServiceError('La fecha del recordatorio no es válida.');
  }
  const existing =
    (await selectReminderByProfile(profileId)) ?? createDefaultReminder(profileId);
  const updated = sanitizeReminderRecord(
    {
      ...existing,
      lastNotifiedDate: dateKey,
      updatedAt: new Date().toISOString(),
    },
    profileId,
  );
  await upsertReminder(updated);
  return updated;
}
