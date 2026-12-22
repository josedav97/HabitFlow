import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { getAllRecords, resetDatabase } from '@/core/db/database';
import { savePreferences } from '@/core/storage/preferences';
import { completeHabit, createHabit } from '@/features/habits/habitService';
import type { HabitInput } from '@/features/habits/types';
import { createProfile } from '@/features/profiles/profileService';
import {
  getReminderSettings,
  saveReminderSettings,
} from '@/features/reminders/reminderService';
import type { ReminderSettings } from '@/features/reminders/types';

const FIXED_NOW = new Date(2026, 11, 21, 19, 0, 0);
const TODAY_KEY = '2026-12-21';

const LEER: HabitInput = {
  name: 'Leer',
  kind: 'build',
  icon: 'book',
  tone: 'blue',
  frequency: { type: 'daily' },
  target: { quantity: 20, unit: 'páginas' },
};

interface NotificationMock {
  shown: Array<{ title: string; options?: NotificationOptions }>;
  requestPermission: ReturnType<typeof vi.fn>;
  setPermission: (permission: NotificationPermission) => void;
}

function installNotificationMock(
  initial: NotificationPermission,
  outcome: NotificationPermission = 'granted',
): NotificationMock {
  const shown: Array<{ title: string; options?: NotificationOptions }> = [];
  const requestPermission = vi.fn(async () => {
    MockNotification.permission = outcome;
    return outcome;
  });
  class MockNotification {
    static permission: NotificationPermission = initial;
    static requestPermission = requestPermission;
    constructor(title: string, options?: NotificationOptions) {
      shown.push({ title, options });
    }
  }
  vi.stubGlobal('Notification', MockNotification);
  return {
    shown,
    requestPermission,
    setPermission: (permission) => {
      MockNotification.permission = permission;
    },
  };
}

async function seedAna() {
  return createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
}

describe('HabitFlow — recordatorios y notificaciones (integración)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(FIXED_NOW);
    await resetDatabase();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    await resetDatabase();
  });

  it('activa y guarda el recordatorio tras pedir permiso de notificaciones', async () => {
    const ana = await seedAna();
    const mock = installNotificationMock('default', 'granted');
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    const toggle = await screen.findByRole('switch', { name: 'Activar recordatorio' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(
      screen.getByText('Al activar el recordatorio te pediremos permiso para mostrar notificaciones.'),
    ).toBeInTheDocument();

    await user.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    expect(mock.requestPermission).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText('Recordatorio diario activado a las 20:00.'),
    ).toBeInTheDocument();
    expect(await getReminderSettings(ana.id)).toMatchObject({
      enabled: true,
      time: '20:00',
    });
    expect(screen.getByText('Notificaciones permitidas en este dispositivo.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Hora del recordatorio'), {
      target: { value: '21:30' },
    });
    await user.click(screen.getByRole('button', { name: 'Guardar hora' }));
    expect(await screen.findByText('Hora del recordatorio actualizada.')).toBeInTheDocument();
    expect(await getReminderSettings(ana.id)).toMatchObject({
      enabled: true,
      time: '21:30',
    });

    unmount();
    window.location.hash = '';
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    const reopenedToggle = await screen.findByRole('switch', {
      name: 'Activar recordatorio',
    });
    expect(reopenedToggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText('Hora del recordatorio')).toHaveValue('21:30');
  });

  it('explica el bloqueo si el navegador deniega las notificaciones', async () => {
    const ana = await seedAna();
    const mock = installNotificationMock('denied');
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    const toggle = await screen.findByRole('switch', { name: 'Activar recordatorio' });
    expect(
      screen.getByText(
        'Las notificaciones están bloqueadas en este navegador. Actívalas desde los ajustes del sitio.',
      ),
    ).toBeInTheDocument();

    await user.click(toggle);

    const deniedCopy =
      'Las notificaciones están bloqueadas en este navegador. Actívalas desde los ajustes del sitio.';
    await waitFor(() =>
      expect(screen.getAllByText(deniedCopy).length).toBeGreaterThanOrEqual(2),
    );
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(mock.requestPermission).not.toHaveBeenCalled();
    expect(await getAllRecords<ReminderSettings>('reminders')).toEqual([]);
    expect(await getReminderSettings(ana.id)).toMatchObject({ enabled: false });
  });

  it('muestra un aviso claro cuando el navegador no admite notificaciones', async () => {
    await seedAna();
    vi.stubGlobal('Notification', undefined);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    const toggle = await screen.findByRole('switch', { name: 'Activar recordatorio' });
    expect(
      screen.getByText('Este navegador no admite notificaciones del sistema.'),
    ).toBeInTheDocument();

    await user.click(toggle);
    await waitFor(() =>
      expect(
        screen.getAllByText('Este navegador no admite notificaciones del sistema.').length,
      ).toBeGreaterThanOrEqual(2),
    );
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(await getAllRecords('reminders')).toEqual([]);
  });

  it('envía una notificación real una sola vez al día si quedan hábitos pendientes', async () => {
    vi.setSystemTime(new Date(2026, 11, 21, 20, 5, 0));
    const ana = await seedAna();
    await createHabit(ana.id, LEER);
    await saveReminderSettings(ana.id, { enabled: true, time: '20:00' });
    const mock = installNotificationMock('granted');

    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    expect(await screen.findByText('Activo cada día a las 20:00.')).toBeInTheDocument();

    await waitFor(() => expect(mock.shown).toHaveLength(1));
    expect(mock.shown[0]).toMatchObject({
      title: 'HabitFlow · Recordatorio diario',
      options: {
        body: 'Te queda 1 hábito pendiente hoy: «Leer».',
        tag: 'habiflow-reminder',
        lang: 'es',
      },
    });
    await waitFor(async () => {
      expect((await getReminderSettings(ana.id)).lastNotifiedDate).toBe(TODAY_KEY);
    });

    // Al reabrir el mismo día no se repite el aviso.
    unmount();
    window.location.hash = '';
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    expect(await screen.findByText('Activo cada día a las 20:00.')).toBeInTheDocument();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(mock.shown).toHaveLength(1);
  });

  it('no envía aviso si todos los hábitos del día ya están completados', async () => {
    vi.setSystemTime(new Date(2026, 11, 21, 20, 5, 0));
    const ana = await seedAna();
    const leer = await createHabit(ana.id, LEER);
    await completeHabit(leer.id, TODAY_KEY);
    await saveReminderSettings(ana.id, { enabled: true, time: '20:00' });
    const mock = installNotificationMock('granted');

    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    expect(await screen.findByText('Activo cada día a las 20:00.')).toBeInTheDocument();

    await waitFor(async () => {
      expect((await getReminderSettings(ana.id)).lastNotifiedDate).toBe(TODAY_KEY);
    });
    expect(mock.shown).toHaveLength(0);
  });

  it('carga los ajustes del perfil activo sin mezclarlos con otro perfil', async () => {
    const ana = await seedAna();
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    await saveReminderSettings(ana.id, { enabled: true, time: '07:30' });
    savePreferences({ activeProfileId: luis.id });
    installNotificationMock('granted');

    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Luis' });

    const toggle = await screen.findByRole('switch', { name: 'Activar recordatorio' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByLabelText('Hora del recordatorio')).toHaveValue('20:00');
    expect(await getReminderSettings(ana.id)).toMatchObject({
      enabled: true,
      time: '07:30',
    });
  });
});
