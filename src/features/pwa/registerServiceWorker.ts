import { useSyncExternalStore } from 'react';

export type OfflineStatus = 'idle' | 'registering' | 'ready' | 'unsupported' | 'error';

let status: OfflineStatus = 'idle';
let registrationPromise: Promise<void> | null = null;
let snapshot: { status: OfflineStatus } = { status };
const subscribers = new Set<() => void>();

function setStatus(next: OfflineStatus): void {
  if (status === next) return;
  status = next;
  snapshot = { status };
  for (const subscriber of subscribers) subscriber();
}

function subscribe(subscriber: () => void): () => void {
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
  };
}

function getSnapshot(): { status: OfflineStatus } {
  return snapshot;
}

/**
 * Registra el service worker que precarga la aplicación para funcionar sin
 * conexión. En desarrollo no se registra para evitar cachés obsoletas.
 */
export async function registerServiceWorker(options: { enabled?: boolean } = {}): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    setStatus('unsupported');
    return;
  }

  const enabled = options.enabled ?? import.meta.env.PROD;
  if (!enabled) {
    setStatus('idle');
    return;
  }

  if (registrationPromise) return registrationPromise;

  setStatus('registering');
  registrationPromise = (async () => {
    try {
      const base = import.meta.env.BASE_URL;
      await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
      await navigator.serviceWorker.ready;
      setStatus('ready');
    } catch {
      setStatus('error');
      registrationPromise = null;
    }
  })();

  return registrationPromise;
}

export function useOfflineStatus(): OfflineStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot).status;
}

/** Reinicia el estado del service worker (solo para pruebas). */
export function resetServiceWorkerStatus(): void {
  status = 'idle';
  registrationPromise = null;
  snapshot = { status };
  for (const subscriber of subscribers) subscriber();
}
