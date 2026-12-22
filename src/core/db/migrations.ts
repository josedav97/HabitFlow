/**
 * Migraciones versionadas de IndexedDB.
 *
 * Reglas:
 * - Nunca se modifica una migración ya publicada: se añade una nueva versión.
 * - Cada store de dominio incluye `profileId` y un índice `by-profile` para
 *   garantizar el aislamiento de datos entre perfiles.
 */
export interface Migration {
  version: number;
  migrate(db: IDBDatabase, transaction: IDBTransaction): void;
}

export const migrations: readonly Migration[] = [
  {
    version: 1,
    migrate(db) {
      const profiles = db.createObjectStore('profiles', { keyPath: 'id' });
      profiles.createIndex('by-name-key', 'nameKey', { unique: true });

      const habits = db.createObjectStore('habits', { keyPath: 'id' });
      habits.createIndex('by-profile', 'profileId');

      const entries = db.createObjectStore('entries', { keyPath: 'id' });
      entries.createIndex('by-profile', 'profileId');
      entries.createIndex('by-habit', 'habitId');
      entries.createIndex('by-habit-date', ['habitId', 'date']);
      entries.createIndex('by-profile-date', ['profileId', 'date']);

      const achievements = db.createObjectStore('achievements', { keyPath: 'id' });
      achievements.createIndex('by-profile', 'profileId');
      achievements.createIndex('by-profile-key', ['profileId', 'key']);
    },
  },
  {
    version: 2,
    migrate(db) {
      const reminders = db.createObjectStore('reminders', { keyPath: 'profileId' });
      reminders.createIndex('by-profile', 'profileId');
    },
  },
];

export const LATEST_DB_VERSION = migrations.reduce(
  (latest, migration) => Math.max(latest, migration.version),
  0,
);

/**
 * Ejecuta las migraciones pendientes dentro de la transacción `versionchange`
 * que IndexedDB abre durante `onupgradeneeded`.
 */
export function runMigrations(
  db: IDBDatabase,
  transaction: IDBTransaction,
  oldVersion: number,
  newVersion: number,
): void {
  const pending = migrations
    .filter((migration) => migration.version > oldVersion && migration.version <= newVersion)
    .sort((a, b) => a.version - b.version);

  for (const migration of pending) {
    migration.migrate(db, transaction);
  }
}
