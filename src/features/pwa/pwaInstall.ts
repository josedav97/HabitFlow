import { useSyncExternalStore } from 'react';

export type PwaInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export interface PwaInstallState {
  canInstall: boolean;
  isStandalone: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(mediaMatch || iosStandalone);
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let isStandalone = detectStandalone();
let canInstall = false;
let listenersAttached = false;
let snapshot: PwaInstallState = { canInstall, isStandalone };
const subscribers = new Set<() => void>();

function emit(): void {
  snapshot = { canInstall, isStandalone };
  for (const subscriber of subscribers) subscriber();
}

function handleBeforeInstallPrompt(event: Event): void {
  event.preventDefault();
  deferredPrompt = event as BeforeInstallPromptEvent;
  canInstall = true;
  emit();
}

function handleAppInstalled(): void {
  deferredPrompt = null;
  canInstall = false;
  isStandalone = true;
  emit();
}

function attachListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;
  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);
}

/**
 * Empieza a escuchar el evento de instalación lo antes posible. Debe
 * invocarse al arrancar la aplicación para no perder el aviso del navegador.
 */
export function initPwaInstallCapture(): void {
  attachListeners();
  const standalone = detectStandalone();
  if (standalone !== isStandalone) {
    isStandalone = standalone;
    emit();
  }
}

function subscribe(subscriber: () => void): () => void {
  attachListeners();
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
  };
}

function getSnapshot(): PwaInstallState {
  return snapshot;
}

/** Muestra el diálogo nativo de instalación si el navegador lo permite. */
export async function promptInstall(): Promise<PwaInstallOutcome> {
  const promptEvent = deferredPrompt;
  if (!promptEvent) return 'unavailable';

  deferredPrompt = null;
  canInstall = false;
  emit();

  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    return choice.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    return 'dismissed';
  }
}

export function usePwaInstall(): PwaInstallState & {
  promptInstall: typeof promptInstall;
} {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { ...state, promptInstall };
}

/** Reinicia el estado capturado (solo para pruebas). */
export function resetPwaInstallState(): void {
  if (typeof window !== 'undefined' && listenersAttached) {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', handleAppInstalled);
  }
  listenersAttached = false;
  deferredPrompt = null;
  canInstall = false;
  isStandalone = false;
  snapshot = { canInstall, isStandalone };
}
