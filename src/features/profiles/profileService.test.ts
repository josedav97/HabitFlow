import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getAllByIndex, getAllRecords, putRecord, resetDatabase } from '@/core/db/database';
import {
  createProfile,
  deleteProfile,
  listProfiles,
  ProfileServiceError,
  updateProfile,
} from './profileService';
import type { Profile, ProfileInput } from './types';

const ANA: ProfileInput = { name: 'Ana', avatar: '🌱', color: 'violet' };

async function expectServiceError(
  promise: Promise<unknown>,
  code: ProfileServiceError['code'],
): Promise<ProfileServiceError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ProfileServiceError);
    const serviceError = error as ProfileServiceError;
    expect(serviceError.code).toBe(code);
    return serviceError;
  }
  throw new Error(`Se esperaba un ProfileServiceError con código ${code}`);
}

describe('servicio de perfiles', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('crea un perfil normalizado y lo persiste en IndexedDB', async () => {
    const profile = await createProfile({
      name: '  Ana   María  ',
      avatar: '🚀',
      color: 'emerald',
    });

    expect(profile.id).toEqual(expect.any(String));
    expect(profile.name).toBe('Ana María');
    expect(profile.nameKey).toBe('ana maría');
    expect(profile.avatar).toBe('🚀');
    expect(profile.color).toBe('emerald');
    expect(new Date(profile.createdAt).toISOString()).toBe(profile.createdAt);
    expect(profile.updatedAt).toBe(profile.createdAt);

    const stored = await getAllRecords<Profile>('profiles');
    expect(stored).toEqual([profile]);
  });

  it('rechaza nombres vacíos, demasiado largos y opciones inválidas', async () => {
    const empty = await expectServiceError(
      createProfile({ ...ANA, name: '   ' }),
      'VALIDATION',
    );
    expect(empty.fieldErrors.name).toBe('Escribe un nombre para el perfil.');

    const tooLong = await expectServiceError(
      createProfile({ ...ANA, name: 'a'.repeat(31) }),
      'VALIDATION',
    );
    expect(tooLong.fieldErrors.name).toContain('30');

    const badAvatar = await expectServiceError(
      createProfile({ ...ANA, avatar: 'no-existe' }),
      'VALIDATION',
    );
    expect(badAvatar.fieldErrors.avatar).toBeDefined();

    const badColor = await expectServiceError(
      createProfile({ ...ANA, color: 'neon' as ProfileInput['color'] }),
      'VALIDATION',
    );
    expect(badColor.fieldErrors.color).toBeDefined();

    expect(await getAllRecords('profiles')).toEqual([]);
  });

  it('impide nombres duplicados sin distinguir mayúsculas ni espacios', async () => {
    await createProfile(ANA);

    const error = await expectServiceError(
      createProfile({ ...ANA, name: '  ANA ' }),
      'DUPLICATE_NAME',
    );
    expect(error.fieldErrors.name).toBe('Ya existe un perfil con ese nombre.');
    expect(await getAllRecords('profiles')).toHaveLength(1);
  });

  it('lista los perfiles ordenados por fecha de creación', async () => {
    const first = await createProfile({ ...ANA, name: 'Primero' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await createProfile({ ...ANA, name: 'Segundo' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const third = await createProfile({ ...ANA, name: 'Tercero' });

    const profiles = await listProfiles();
    expect(profiles.map((profile) => profile.id)).toEqual([first.id, second.id, third.id]);
  });

  it('edita un perfil conservando su id y fecha de creación', async () => {
    const created = await createProfile(ANA);
    await new Promise((resolve) => setTimeout(resolve, 5));

    const updated = await updateProfile(created.id, {
      name: 'Ana López',
      avatar: '🦊',
      color: 'rose',
    });

    expect(updated.id).toBe(created.id);
    expect(updated.name).toBe('Ana López');
    expect(updated.nameKey).toBe('ana lópez');
    expect(updated.avatar).toBe('🦊');
    expect(updated.color).toBe('rose');
    expect(updated.createdAt).toBe(created.createdAt);
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(created.updatedAt).getTime(),
    );
    expect(await getAllRecords('profiles')).toEqual([updated]);
  });

  it('permite cambiar solo las mayúsculas del propio nombre pero no pisar otro perfil', async () => {
    const ana = await createProfile(ANA);
    await createProfile({ ...ANA, name: 'Luis' });

    const renamedSelf = await updateProfile(ana.id, { ...ANA, name: 'ANA' });
    expect(renamedSelf.name).toBe('ANA');
    expect(renamedSelf.nameKey).toBe('ana');

    const duplicate = await expectServiceError(
      updateProfile(ana.id, { ...ANA, name: 'luis' }),
      'DUPLICATE_NAME',
    );
    expect(duplicate.fieldErrors.name).toBeDefined();
  });

  it('devuelve NOT_FOUND al editar o eliminar un perfil inexistente', async () => {
    await expectServiceError(
      updateProfile('no-existe', ANA),
      'NOT_FOUND',
    );
    await expectServiceError(deleteProfile('no-existe'), 'NOT_FOUND');
  });

  it('elimina en cascada los datos del perfil sin tocar los de otros perfiles', async () => {
    const ana = await createProfile({ ...ANA, name: 'Ana' });
    const luis = await createProfile({ ...ANA, name: 'Luis' });

    await putRecord('habits', { id: 'h-a', profileId: ana.id, name: 'Leer' });
    await putRecord('habits', { id: 'h-b', profileId: luis.id, name: 'Correr' });
    await putRecord('entries', {
      id: 'e-a',
      profileId: ana.id,
      habitId: 'h-a',
      date: '2026-12-20',
      status: 'completed',
    });
    await putRecord('entries', {
      id: 'e-b',
      profileId: luis.id,
      habitId: 'h-b',
      date: '2026-12-20',
      status: 'completed',
    });
    await putRecord('achievements', { id: 'a-a', profileId: ana.id, key: 'streak-3' });
    await putRecord('achievements', { id: 'a-b', profileId: luis.id, key: 'streak-3' });

    await deleteProfile(ana.id);

    expect((await listProfiles()).map((profile) => profile.id)).toEqual([luis.id]);
    expect(await getAllByIndex('habits', 'by-profile', ana.id)).toEqual([]);
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toEqual([]);
    expect(await getAllByIndex('achievements', 'by-profile', ana.id)).toEqual([]);

    expect(await getAllByIndex('habits', 'by-profile', luis.id)).toHaveLength(1);
    expect(await getAllByIndex('entries', 'by-profile', luis.id)).toHaveLength(1);
    expect(await getAllByIndex('achievements', 'by-profile', luis.id)).toHaveLength(1);
  });
});
