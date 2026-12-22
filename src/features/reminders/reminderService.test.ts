import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getAllRecords, resetDatabase } from '@/core/db/database';
import { createProfile, deleteProfile } from '@/features/profiles/profileService';
import {
  getReminderSettings,
  markReminderNotified,
  ReminderServiceError,
  saveReminderSettings,
} from './reminderService';
import type { ReminderSettings } from './types';

async function expectReminderError(promise: Promise<unknown>): Promise<ReminderServiceError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ReminderServiceError);
    return error as ReminderServiceError;
  }
  throw new Error('Se esperaba un ReminderServiceError');
}

describe('servicio de recordatorios', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('devuelve ajustes por defecto y guarda cambios válidos por perfil', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });

    expect(await getReminderSettings(ana.id)).toMatchObject({
      profileId: ana.id,
      enabled: false,
      time: '20:00',
      lastNotifiedDate: null,
    });

    const saved = await saveReminderSettings(ana.id, { enabled: true, time: '07:45' });
    expect(saved).toMatchObject({
      profileId: ana.id,
      enabled: true,
      time: '07:45',
      lastNotifiedDate: null,
    });

    expect(await getReminderSettings(ana.id)).toEqual(saved);
    expect(await getReminderSettings(luis.id)).toMatchObject({
      profileId: luis.id,
      enabled: false,
      time: '20:00',
    });
    expect(await getAllRecords<ReminderSettings>('reminders')).toHaveLength(1);
  });

  it('rechaza horas inválidas y perfiles inexistentes sin escribir nada', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });

    await expectReminderError(
      saveReminderSettings(ana.id, { enabled: true, time: '25:00' }),
    );
    await expectReminderError(
      saveReminderSettings('perfil-inexistente', { enabled: true, time: '20:00' }),
    );

    expect(await getAllRecords('reminders')).toEqual([]);
  });

  it('marca el aviso diario enviado y conserva la marca al cambiar la hora', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });

    const marked = await markReminderNotified(ana.id, '2026-12-21');
    expect(marked).toMatchObject({
      profileId: ana.id,
      enabled: false,
      time: '20:00',
      lastNotifiedDate: '2026-12-21',
    });

    const saved = await saveReminderSettings(ana.id, { enabled: true, time: '21:15' });
    expect(saved).toMatchObject({
      enabled: true,
      time: '21:15',
      lastNotifiedDate: '2026-12-21',
    });

    await expectReminderError(markReminderNotified(ana.id, '2026-02-30'));
    expect(await getReminderSettings(ana.id)).toEqual(saved);
  });

  it('borra el recordatorio en cascada al eliminar el perfil', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    await saveReminderSettings(ana.id, { enabled: true, time: '08:00' });
    await saveReminderSettings(luis.id, { enabled: true, time: '09:00' });

    await deleteProfile(ana.id);

    const stored = await getAllRecords<ReminderSettings>('reminders');
    expect(stored).toHaveLength(1);
    expect(stored[0].profileId).toBe(luis.id);
  });
});
