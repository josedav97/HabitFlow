import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showHabitNotification,
} from './notificationService';

describe('notificaciones del sistema', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('informa cuando el navegador no admite notificaciones', async () => {
    vi.stubGlobal('Notification', undefined);
    expect(getNotificationPermission()).toBe('unsupported');
    await expect(requestNotificationPermission()).resolves.toBe('unsupported');
    await expect(
      showHabitNotification({ title: 'Hola', body: 'Mundo' }),
    ).resolves.toBe(false);
  });

  it('solicita permiso y usa la API Notification si no hay service worker', async () => {
    const shown: Array<{ title: string; options?: NotificationOptions }> = [];
    class MockNotification {
      static permission: NotificationPermission = 'default';
      static requestPermission = vi.fn(async () => {
        MockNotification.permission = 'granted';
        return 'granted' as NotificationPermission;
      });
      constructor(title: string, options?: NotificationOptions) {
        shown.push({ title, options });
      }
    }
    vi.stubGlobal('Notification', MockNotification);
    vi.stubGlobal('navigator', {});

    expect(getNotificationPermission()).toBe('default');
    await expect(requestNotificationPermission()).resolves.toBe('granted');
    await expect(
      showHabitNotification({ title: 'Recordatorio', body: 'Te queda un hábito.' }),
    ).resolves.toBe(true);
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({
      title: 'Recordatorio',
      options: {
        body: 'Te queda un hábito.',
        tag: 'habiflow-reminder',
        lang: 'es',
      },
    });
  });

  it('prefiere el service worker registrado para mostrar la notificación', async () => {
    class MockNotification {
      static permission: NotificationPermission = 'granted';
      constructor() {
        throw new Error('No debería usarse el constructor directo');
      }
    }
    const showNotification = vi.fn(async () => undefined);
    vi.stubGlobal('Notification', MockNotification);
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: vi.fn(async () => ({ showNotification })),
      },
    });

    await expect(
      showHabitNotification({ title: 'Recordatorio', body: 'Hábitos pendientes.' }),
    ).resolves.toBe(true);
    expect(showNotification).toHaveBeenCalledWith(
      'Recordatorio',
      expect.objectContaining({ body: 'Hábitos pendientes.', tag: 'habiflow-reminder' }),
    );
  });

  it('no muestra nada si el permiso está denegado', async () => {
    class MockNotification {
      static permission: NotificationPermission = 'denied';
    }
    vi.stubGlobal('Notification', MockNotification);
    vi.stubGlobal('navigator', {});

    await expect(
      showHabitNotification({ title: 'Recordatorio', body: 'Pendiente.' }),
    ).resolves.toBe(false);
  });
});
