import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getAllByIndex, resetDatabase } from '@/core/db/database';
import { createProfile, deleteProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';
import {
  archiveHabit,
  clearHabitCompletion,
  completeHabit,
  createHabit,
  deleteHabit,
  getHabitEntry,
  HabitServiceError,
  listEntries,
  listHabits,
  recordRelapse,
  restoreHabit,
  toggleHabitCompletion,
  undoRelapse,
  updateHabit,
} from './habitService';
import type { HabitInput } from './types';

const BUILD: HabitInput = {
  name: 'Beber agua',
  kind: 'build',
  icon: 'water',
  tone: 'blue',
  frequency: { type: 'daily' },
  target: { quantity: 8, unit: 'vasos' },
};

const QUIT: HabitInput = {
  name: 'Dejar de fumar',
  kind: 'quit',
  icon: 'smoke',
  tone: 'rose',
  frequency: { type: 'daily' },
  target: null,
};

const DATE = '2026-12-20';

async function expectHabitError(
  promise: Promise<unknown>,
  code: HabitServiceError['code'],
): Promise<HabitServiceError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(HabitServiceError);
    const serviceError = error as HabitServiceError;
    expect(serviceError.code).toBe(code);
    return serviceError;
  }
  throw new Error(`Se esperaba un HabitServiceError con código ${code}`);
}

describe('servicio de hábitos', () => {
  let ana: Profile;
  let luis: Profile;

  beforeEach(async () => {
    await resetDatabase();
    ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('crea un hábito positivo normalizado y lo persiste en IndexedDB', async () => {
    const habit = await createHabit(ana.id, {
      ...BUILD,
      name: '  Beber   agua  ',
      frequency: { type: 'weekdays', days: [5, 1, 3, 1] },
      target: { quantity: 8, unit: '  vasos ' },
    });

    expect(habit).toMatchObject({
      profileId: ana.id,
      name: 'Beber agua',
      nameKey: 'beber agua',
      kind: 'build',
      icon: 'water',
      tone: 'blue',
      frequency: { type: 'weekdays', days: [1, 3, 5] },
      target: { quantity: 8, unit: 'vasos' },
      status: 'active',
      archivedAt: null,
    });
    expect(habit.id).toEqual(expect.any(String));
    expect(habit.createdAt).toBe(habit.updatedAt);
    expect(await listHabits(ana.id)).toEqual([habit]);
  });

  it('fuerza frecuencia diaria y sin objetivo en los hábitos a abandonar', async () => {
    const habit = await createHabit(ana.id, {
      ...QUIT,
      frequency: { type: 'weekly', timesPerWeek: 3 },
      target: { quantity: 5, unit: 'cigarrillos' },
    });

    expect(habit.frequency).toEqual({ type: 'daily' });
    expect(habit.target).toBeNull();
    expect(habit.kind).toBe('quit');
  });

  it('rechaza entradas inválidas con errores por campo', async () => {
    const empty = await expectHabitError(
      createHabit(ana.id, { ...BUILD, name: '   ' }),
      'VALIDATION',
    );
    expect(empty.fieldErrors.name).toBe('Escribe un nombre para el hábito.');

    const tooLong = await expectHabitError(
      createHabit(ana.id, { ...BUILD, name: 'a'.repeat(49) }),
      'VALIDATION',
    );
    expect(tooLong.fieldErrors.name).toContain('48');

    const badKind = await expectHabitError(
      createHabit(ana.id, { ...BUILD, kind: 'otro' as HabitInput['kind'] }),
      'VALIDATION',
    );
    expect(badKind.fieldErrors.kind).toBeDefined();

    const badIcon = await expectHabitError(
      createHabit(ana.id, { ...BUILD, icon: 'no-existe' as HabitInput['icon'] }),
      'VALIDATION',
    );
    expect(badIcon.fieldErrors.icon).toBeDefined();

    const badTone = await expectHabitError(
      createHabit(ana.id, { ...BUILD, tone: 'neon' as HabitInput['tone'] }),
      'VALIDATION',
    );
    expect(badTone.fieldErrors.tone).toBeDefined();

    const noDays = await expectHabitError(
      createHabit(ana.id, { ...BUILD, frequency: { type: 'weekdays', days: [] } }),
      'VALIDATION',
    );
    expect(noDays.fieldErrors.frequency).toBe('Elige al menos un día de la semana.');

    for (const timesPerWeek of [0, 8, 1.5]) {
      const badWeekly = await expectHabitError(
        createHabit(ana.id, { ...BUILD, frequency: { type: 'weekly', timesPerWeek } }),
        'VALIDATION',
      );
      expect(badWeekly.fieldErrors.frequency).toContain('1 y 7');
    }

    const noTarget = await expectHabitError(
      createHabit(ana.id, { ...BUILD, target: null }),
      'VALIDATION',
    );
    expect(noTarget.fieldErrors.targetQuantity).toBeDefined();
    expect(noTarget.fieldErrors.targetUnit).toBeDefined();

    for (const quantity of [0, 1000, 1.5]) {
      const badQuantity = await expectHabitError(
        createHabit(ana.id, { ...BUILD, target: { quantity, unit: 'vasos' } }),
        'VALIDATION',
      );
      expect(badQuantity.fieldErrors.targetQuantity).toContain('1 y 999');
    }

    const emptyUnit = await expectHabitError(
      createHabit(ana.id, { ...BUILD, target: { quantity: 8, unit: '   ' } }),
      'VALIDATION',
    );
    expect(emptyUnit.fieldErrors.targetUnit).toBeDefined();

    const longUnit = await expectHabitError(
      createHabit(ana.id, { ...BUILD, target: { quantity: 8, unit: 'a'.repeat(25) } }),
      'VALIDATION',
    );
    expect(longUnit.fieldErrors.targetUnit).toContain('24');

    expect(await listHabits(ana.id)).toEqual([]);
  });

  it('impide nombres duplicados dentro de un perfil (también archivados) pero no entre perfiles', async () => {
    await createHabit(ana.id, BUILD);

    const duplicate = await expectHabitError(
      createHabit(ana.id, { ...BUILD, name: '  BEBER AGUA ' }),
      'DUPLICATE_NAME',
    );
    expect(duplicate.fieldErrors.name).toBe(
      'Ya existe un hábito con ese nombre en este perfil.',
    );

    const otherProfile = await createHabit(luis.id, BUILD);
    expect(otherProfile.name).toBe('Beber agua');

    const archived = await createHabit(ana.id, QUIT);
    await archiveHabit(archived.id);
    await expectHabitError(createHabit(ana.id, QUIT), 'DUPLICATE_NAME');

    expect(await listHabits(ana.id)).toHaveLength(2);
    expect(await listHabits(luis.id)).toHaveLength(1);
  });

  it('devuelve NOT_FOUND al crear para un perfil inexistente', async () => {
    await expectHabitError(createHabit('perfil-fantasma', BUILD), 'NOT_FOUND');
  });

  it('lista los hábitos ordenados por fecha de creación', async () => {
    const first = await createHabit(ana.id, BUILD);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await createHabit(ana.id, { ...QUIT, name: 'Dejar de fumar' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const third = await createHabit(ana.id, { ...BUILD, name: 'Leer' });

    expect((await listHabits(ana.id)).map((habit) => habit.id)).toEqual([
      first.id,
      second.id,
      third.id,
    ]);
  });

  it('edita un hábito conservando id, perfil y fecha de creación', async () => {
    const created = await createHabit(ana.id, {
      ...BUILD,
      frequency: { type: 'weekly', timesPerWeek: 3 },
    });
    await new Promise((resolve) => setTimeout(resolve, 5));

    const updated = await updateHabit(created.id, {
      ...BUILD,
      name: 'Beber más agua',
      tone: 'teal',
      frequency: { type: 'weekdays', days: [4, 2, 2] },
      target: { quantity: 2, unit: ' litros ' },
    });

    expect(updated).toMatchObject({
      id: created.id,
      profileId: ana.id,
      createdAt: created.createdAt,
      name: 'Beber más agua',
      nameKey: 'beber más agua',
      tone: 'teal',
      frequency: { type: 'weekdays', days: [2, 4] },
      target: { quantity: 2, unit: 'litros' },
      status: 'active',
      archivedAt: null,
    });
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(created.updatedAt).getTime(),
    );

    const renamedSelf = await updateHabit(created.id, {
      ...BUILD,
      name: 'BEBER MÁS AGUA',
    });
    expect(renamedSelf.name).toBe('BEBER MÁS AGUA');

    await createHabit(ana.id, QUIT);
    await expectHabitError(
      updateHabit(created.id, { ...BUILD, name: 'dejar de fumar' }),
      'DUPLICATE_NAME',
    );

    const toQuit = await updateHabit(created.id, {
      ...QUIT,
      name: 'Beber más agua',
      frequency: { type: 'weekdays', days: [1] },
      target: { quantity: 3, unit: 'x' },
    });
    expect(toQuit.frequency).toEqual({ type: 'daily' });
    expect(toQuit.target).toBeNull();

    await expectHabitError(updateHabit('no-existe', BUILD), 'NOT_FOUND');
  });

  it('archiva, reactiva y bloquea registros en hábitos archivados', async () => {
    const habit = await createHabit(ana.id, BUILD);

    const archived = await archiveHabit(habit.id);
    expect(archived.status).toBe('archived');
    expect(archived.archivedAt).toEqual(expect.any(String));
    expect(archived.createdAt).toBe(habit.createdAt);
    expect(await archiveHabit(habit.id)).toEqual(archived);

    await expectHabitError(toggleHabitCompletion(habit.id, DATE), 'ARCHIVED');
    await expectHabitError(completeHabit(habit.id, DATE), 'ARCHIVED');

    const quit = await createHabit(ana.id, QUIT);
    await archiveHabit(quit.id);
    await expectHabitError(recordRelapse(quit.id, DATE), 'ARCHIVED');

    const restored = await restoreHabit(habit.id);
    expect(restored.status).toBe('active');
    expect(restored.archivedAt).toBeNull();
    expect(await restoreHabit(habit.id)).toEqual(restored);

    await expectHabitError(archiveHabit('no-existe'), 'NOT_FOUND');
    await expectHabitError(restoreHabit('no-existe'), 'NOT_FOUND');
  });

  it('registra y deshace el cumplimiento diario de un hábito positivo', async () => {
    const habit = await createHabit(ana.id, BUILD);

    const first = await toggleHabitCompletion(habit.id, DATE);
    expect(first.completed).toBe(true);
    expect(first.entry).toMatchObject({
      id: `${habit.id}:${DATE}`,
      profileId: ana.id,
      habitId: habit.id,
      date: DATE,
      status: 'completed',
      count: 8,
      note: null,
    });
    expect(await getHabitEntry(habit.id, DATE)).toEqual(first.entry);
    expect(await listEntries(ana.id)).toEqual([first.entry]);

    const second = await toggleHabitCompletion(habit.id, DATE);
    expect(second).toEqual({ completed: false, entry: null });
    expect(await getHabitEntry(habit.id, DATE)).toBeUndefined();

    const completed = await completeHabit(habit.id, DATE);
    expect(await completeHabit(habit.id, DATE)).toEqual(completed);

    await clearHabitCompletion(habit.id, DATE);
    expect(await getHabitEntry(habit.id, DATE)).toBeUndefined();

    await expectHabitError(toggleHabitCompletion(habit.id, '2026-02-30'), 'VALIDATION');
    await expectHabitError(toggleHabitCompletion('no-existe', DATE), 'NOT_FOUND');
  });

  it('registra días limpios y recaídas con nota en hábitos a abandonar', async () => {
    const habit = await createHabit(ana.id, QUIT);

    const clean = await toggleHabitCompletion(habit.id, DATE);
    expect(clean.completed).toBe(true);
    expect(clean.entry).toMatchObject({ status: 'completed', count: 1, note: null });

    const relapse = await recordRelapse(habit.id, DATE, '  Cena con amigos  ');
    expect(relapse).toMatchObject({
      id: `${habit.id}:${DATE}`,
      status: 'relapse',
      count: 0,
      note: 'Cena con amigos',
      createdAt: clean.entry?.createdAt,
    });
    expect(await listEntries(ana.id)).toEqual([relapse]);

    // Quitar el completado no borra una recaída.
    await clearHabitCompletion(habit.id, DATE);
    expect(await getHabitEntry(habit.id, DATE)).toEqual(relapse);

    await undoRelapse(habit.id, DATE);
    expect(await getHabitEntry(habit.id, DATE)).toBeUndefined();

    const relapseWithoutNote = await recordRelapse(habit.id, '2026-12-21', '   ');
    expect(relapseWithoutNote.note).toBeNull();

    await expectHabitError(
      recordRelapse(habit.id, '2026-12-22', 'a'.repeat(281)),
      'VALIDATION',
    );

    // Deshacer una recaída no elimina un día limpio.
    await completeHabit(habit.id, DATE);
    await undoRelapse(habit.id, DATE);
    expect((await getHabitEntry(habit.id, DATE))?.status).toBe('completed');

    const build = await createHabit(ana.id, { ...BUILD, name: 'Leer' });
    await expectHabitError(recordRelapse(build.id, DATE), 'VALIDATION');
    await expectHabitError(recordRelapse(habit.id, 'fecha-mala'), 'VALIDATION');
  });

  it('elimina un hábito con sus registros sin afectar a otros hábitos ni perfiles', async () => {
    const water = await createHabit(ana.id, BUILD);
    const read = await createHabit(ana.id, {
      ...BUILD,
      name: 'Leer',
      icon: 'book',
      target: { quantity: 20, unit: 'páginas' },
    });
    const luisHabit = await createHabit(luis.id, { ...BUILD, name: 'Correr', icon: 'run' });

    await completeHabit(water.id, DATE);
    await completeHabit(read.id, DATE);
    await completeHabit(luisHabit.id, '2026-12-19');

    await deleteHabit(water.id);

    expect((await listHabits(ana.id)).map((habit) => habit.id)).toEqual([read.id]);
    expect((await listEntries(ana.id)).map((entry) => entry.habitId)).toEqual([read.id]);
    expect(await listEntries(luis.id)).toHaveLength(1);
    await expectHabitError(deleteHabit(water.id), 'NOT_FOUND');

    // El borrado en cascada del perfil también elimina hábitos y registros reales.
    await deleteProfile(ana.id);
    expect(await getAllByIndex('habits', 'by-profile', ana.id)).toEqual([]);
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toEqual([]);
    expect(await listHabits(luis.id)).toHaveLength(1);
    expect(await listEntries(luis.id)).toHaveLength(1);
  });
});
