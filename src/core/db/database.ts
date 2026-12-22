import { LATEST_DB_VERSION, runMigrations } from './migrations';

export const DATABASE_NAME = 'habiflow';

/** Stores de dominio. Todos salvo `profiles` se filtran siempre por `profileId`. */
export type StoreName = 'profiles' | 'habits' | 'entries' | 'achievements' | 'reminders';

let connection: Promise<IDBDatabase> | null = null;

function openConnection(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no está disponible en este entorno.'));
      return;
    }

    const request = indexedDB.open(name, LATEST_DB_VERSION);

    request.onupgradeneeded = (event) => {
      const transaction = request.transaction;
      if (!transaction) return;
      try {
        runMigrations(
          request.result,
          transaction,
          event.oldVersion,
          event.newVersion ?? LATEST_DB_VERSION,
        );
      } catch (error) {
        transaction.abort();
        reject(
          error instanceof Error
            ? error
            : new Error('La migración de la base de datos no se pudo completar.'),
        );
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        if (name === DATABASE_NAME) connection = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      reject(request.error ?? new Error('No se pudo abrir la base de datos.'));
    };
  });
}

/** Abre (o reutiliza) la conexión a la base de datos local. */
export function openDatabase(): Promise<IDBDatabase> {
  if (!connection) {
    connection = openConnection(DATABASE_NAME).catch((error: unknown) => {
      connection = null;
      throw error;
    });
  }
  return connection;
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Error de IndexedDB.'));
  });
}

export function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('La transacción de IndexedDB falló.'));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('La transacción de IndexedDB fue cancelada.'));
  });
}

/**
 * Ejecuta trabajo asíncrono dentro de una transacción. El callback solo debe
 * esperar peticiones de la propia transacción para evitar que se cierre antes
 * de tiempo.
 */
export async function withTransaction<T>(
  stores: StoreName | StoreName[],
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => Promise<T> | T,
): Promise<T> {
  const db = await openDatabase();
  const transaction = db.transaction(stores, mode);
  const completed = transactionDone(transaction);

  try {
    const result = await work(transaction);
    await completed;
    return result;
  } catch (error) {
    try {
      transaction.abort();
    } catch {
      // La transacción ya había terminado o se estaba cancelando.
    }
    await completed.catch(() => undefined);
    throw error;
  }
}

export async function getRecord<T>(store: StoreName, key: IDBValidKey): Promise<T | undefined> {
  return withTransaction(store, 'readonly', (transaction) =>
    requestToPromise(transaction.objectStore(store).get(key) as IDBRequest<T | undefined>),
  );
}

export async function getAllRecords<T>(store: StoreName): Promise<T[]> {
  return withTransaction(store, 'readonly', (transaction) =>
    requestToPromise(transaction.objectStore(store).getAll() as IDBRequest<T[]>),
  );
}

export async function getAllByIndex<T>(
  store: StoreName,
  indexName: string,
  query: IDBValidKey | IDBKeyRange,
): Promise<T[]> {
  return withTransaction(store, 'readonly', (transaction) =>
    requestToPromise(
      transaction.objectStore(store).index(indexName).getAll(query) as IDBRequest<T[]>,
    ),
  );
}

export async function putRecord<T>(store: StoreName, value: T): Promise<void> {
  await withTransaction(store, 'readwrite', (transaction) =>
    requestToPromise(transaction.objectStore(store).put(value)),
  );
}

export async function deleteRecord(store: StoreName, key: IDBValidKey): Promise<void> {
  await withTransaction(store, 'readwrite', (transaction) =>
    requestToPromise(transaction.objectStore(store).delete(key)),
  );
}

/**
 * Elimina todos los registros de un store cuyo índice coincida con `query`.
 * Debe invocarse con una transacción `readwrite` abierta sobre ese store.
 */
export async function deleteByIndex(
  transaction: IDBTransaction,
  store: StoreName,
  indexName: string,
  query: IDBValidKey | IDBKeyRange,
): Promise<void> {
  const objectStore = transaction.objectStore(store);
  const keys = await requestToPromise(objectStore.index(indexName).getAllKeys(query));
  await Promise.all(keys.map((key) => requestToPromise(objectStore.delete(key))));
}

/** Cierra la conexión activa (útil antes de eliminar la base de datos). */
export async function closeDatabase(): Promise<void> {
  const current = connection;
  connection = null;
  if (!current) return;
  try {
    (await current).close();
  } catch {
    // La conexión nunca llegó a abrirse.
  }
}

/**
 * Elimina por completo la base de datos local. Pensado para pruebas y para
 * recuperarse de una base corrupta; no se usa en el flujo normal.
 */
export async function resetDatabase(): Promise<void> {
  await closeDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('No se pudo eliminar la base de datos.'));
    request.onblocked = () => resolve();
  });
}
