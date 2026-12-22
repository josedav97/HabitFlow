import { getRecord, putRecord } from '@/core/db/database';
import { sanitizeReminderRecord } from './reminderLogic';
import type { ReminderSettings } from './types';

const STORE = 'reminders';

export async function selectReminderByProfile(
  profileId: string,
): Promise<ReminderSettings | null> {
  const record = await getRecord<unknown>(STORE, profileId);
  if (!record) return null;
  return sanitizeReminderRecord(record, profileId);
}

export async function upsertReminder(reminder: ReminderSettings): Promise<void> {
  await putRecord(STORE, reminder);
}
