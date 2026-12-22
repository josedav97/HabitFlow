import {
  deleteByIndex,
  getAllByIndex,
  getAllRecords,
  getRecord,
  putRecord,
  requestToPromise,
  withTransaction,
} from '@/core/db/database';
import type { Profile } from './types';

const STORE = 'profiles';

export async function selectAllProfiles(): Promise<Profile[]> {
  const profiles = await getAllRecords<Profile>(STORE);
  return profiles.sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name, 'es'),
  );
}

export async function selectProfileById(id: string): Promise<Profile | undefined> {
  return getRecord<Profile>(STORE, id);
}

export async function selectProfileByNameKey(nameKey: string): Promise<Profile | undefined> {
  const matches = await getAllByIndex<Profile>(STORE, 'by-name-key', nameKey);
  return matches[0];
}

export async function upsertProfile(profile: Profile): Promise<void> {
  await putRecord(STORE, profile);
}

/**
 * Elimina un perfil y, en la misma transacción, todos sus datos asociados
 * (hábitos, registros y logros). Devuelve `false` si el perfil no existía.
 */
export async function deleteProfileWithData(id: string): Promise<boolean> {
  return withTransaction(
    ['profiles', 'habits', 'entries', 'achievements', 'reminders'],
    'readwrite',
    async (transaction) => {
      const existing = await requestToPromise(
        transaction.objectStore('profiles').get(id) as IDBRequest<Profile | undefined>,
      );
      if (!existing) return false;

      await deleteByIndex(transaction, 'habits', 'by-profile', id);
      await deleteByIndex(transaction, 'entries', 'by-profile', id);
      await deleteByIndex(transaction, 'achievements', 'by-profile', id);
      await deleteByIndex(transaction, 'reminders', 'by-profile', id);
      await requestToPromise(transaction.objectStore('profiles').delete(id));
      return true;
    },
  );
}
