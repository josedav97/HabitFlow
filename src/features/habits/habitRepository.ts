import {
  deleteByIndex,
  getAllByIndex,
  getRecord,
  putRecord,
  requestToPromise,
  withTransaction,
} from '@/core/db/database';
import type { Habit, HabitEntry } from './types';
import { isStoredEntry, isStoredHabit } from './habitValidation';

const HABITS = 'habits';
const ENTRIES = 'entries';

export function sortHabits(habits: Habit[]): Habit[] {
  return [...habits].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name, 'es'),
  );
}

export async function selectHabitsByProfile(profileId: string): Promise<Habit[]> {
  const records = await getAllByIndex<unknown>(HABITS, 'by-profile', profileId);
  return sortHabits(records.filter(isStoredHabit));
}

export async function selectHabitById(id: string): Promise<Habit | undefined> {
  return getRecord<Habit>(HABITS, id);
}

export async function upsertHabit(habit: Habit): Promise<void> {
  await putRecord(HABITS, habit);
}

export async function selectEntriesByProfile(profileId: string): Promise<HabitEntry[]> {
  const records = await getAllByIndex<unknown>(ENTRIES, 'by-profile', profileId);
  const entries = records.filter(isStoredEntry);
  return entries.sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );
}

export async function selectEntryById(id: string): Promise<HabitEntry | undefined> {
  return getRecord<HabitEntry>(ENTRIES, id);
}

export async function upsertEntry(entry: HabitEntry): Promise<void> {
  await putRecord(ENTRIES, entry);
}

export async function deleteEntryById(id: string): Promise<void> {
  await withTransaction(ENTRIES, 'readwrite', (transaction) =>
    requestToPromise(transaction.objectStore(ENTRIES).delete(id)),
  );
}

/**
 * Elimina un hábito, todos sus registros y sus logros en la misma transacción.
 * Devuelve `false` si el hábito no existía.
 */
export async function deleteHabitWithEntries(id: string): Promise<boolean> {
  return withTransaction(
    [HABITS, ENTRIES, 'achievements'],
    'readwrite',
    async (transaction) => {
      const existing = await requestToPromise(
        transaction.objectStore(HABITS).get(id) as IDBRequest<Habit | undefined>,
      );
      if (!existing) return false;

      await deleteByIndex(transaction, ENTRIES, 'by-habit', id);

      const achievementsStore = transaction.objectStore('achievements');
      const achievements = await requestToPromise(
        achievementsStore.index('by-profile').getAll(existing.profileId) as IDBRequest<
          Array<{ id?: unknown; habitId?: unknown }>
        >,
      );
      await Promise.all(
        achievements
          .filter((achievement) => typeof achievement.id === 'string' && achievement.habitId === id)
          .map((achievement) =>
            requestToPromise(achievementsStore.delete(achievement.id as string)),
          ),
      );

      await requestToPromise(transaction.objectStore(HABITS).delete(id));
      return true;
    },
  );
}
