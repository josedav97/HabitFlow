import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  closeDatabase,
  getAllRecords,
  getRecord,
  openDatabase,
  putRecord,
  resetDatabase,
} from './database';
import { LATEST_DB_VERSION } from './migrations';

describe('capa IndexedDB', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('crea la base de datos con la versión y los stores esperados', async () => {
    const db = await openDatabase();

    expect(db.version).toBe(LATEST_DB_VERSION);
    expect(Array.from(db.objectStoreNames).sort()).toEqual([
      'achievements',
      'entries',
      'habits',
      'profiles',
      'reminders',
    ]);
  });

  it('define índices por perfil en todos los stores de dominio', async () => {
    const db = await openDatabase();
    const transaction = db.transaction(
      ['profiles', 'habits', 'entries', 'achievements', 'reminders'],
      'readonly',
    );

    expect(Array.from(transaction.objectStore('profiles').indexNames)).toContain('by-name-key');

    for (const store of ['habits', 'entries', 'achievements', 'reminders'] as const) {
      expect(Array.from(transaction.objectStore(store).indexNames)).toContain('by-profile');
    }

    expect(Array.from(transaction.objectStore('entries').indexNames)).toEqual(
      expect.arrayContaining(['by-habit', 'by-habit-date', 'by-profile-date']),
    );
    expect(Array.from(transaction.objectStore('achievements').indexNames)).toContain(
      'by-profile-key',
    );
  });

  it('persiste los datos al cerrar y reabrir la conexión', async () => {
    await putRecord('profiles', { id: 'p1', name: 'Ana' });
    await closeDatabase();

    const record = await getRecord<{ id: string; name: string }>('profiles', 'p1');
    expect(record).toEqual({ id: 'p1', name: 'Ana' });
    expect(await getAllRecords('profiles')).toHaveLength(1);
  });

  it('rechaza nombres duplicados gracias al índice único', async () => {
    await putRecord('profiles', { id: 'p1', name: 'Ana', nameKey: 'ana' });

    await expect(
      putRecord('profiles', { id: 'p2', name: 'ana', nameKey: 'ana' }),
    ).rejects.toMatchObject({ name: 'ConstraintError' });
  });

  it('resetDatabase elimina todos los datos', async () => {
    await putRecord('profiles', { id: 'p1', name: 'Ana' });

    await resetDatabase();

    expect(await getAllRecords('profiles')).toEqual([]);
  });
});
