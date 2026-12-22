export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (getNotificationPermission() === 'unsupported') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return getNotificationPermission();
  }
}

export interface HabitNotificationContent {
  title: string;
  body: string;
}

async function getActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return (await navigator.serviceWorker.getRegistration()) ?? null;
  } catch {
    return null;
  }
}

/**
 * Muestra una notificación del sistema real. Usa el service worker cuando
 * existe (mejor soporte en la app instalada) y la API `Notification` como
 * alternativa en navegadores sin service worker.
 */
export async function showHabitNotification(
  content: HabitNotificationContent,
): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;

  const base = import.meta.env.BASE_URL;
  const options: NotificationOptions = {
    body: content.body,
    icon: `${base}icons/icon-192.png`,
    badge: `${base}icons/icon-192.png`,
    tag: 'habiflow-reminder',
    lang: 'es',
  };

  try {
    const registration = await getActiveServiceWorkerRegistration();
    if (registration && typeof registration.showNotification === 'function') {
      await registration.showNotification(content.title, options);
      return true;
    }
    new Notification(content.title, options);
    return true;
  } catch {
    return false;
  }
}
