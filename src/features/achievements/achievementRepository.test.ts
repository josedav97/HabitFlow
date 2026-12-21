import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getAllByIndex, putRecord, resetDatabase } from '@/core/db/database';
import { createHabit, deleteHabit } from '@/features/habits/habitService';
import { createProfile } from '@/features/profiles/profileService';
import { achievementId, achievementKey } from './achievementLogic';
import { insertAchievements, selectAchievementsByProfile } from './achievementRepository';
import type { Achievement } from './types';

describe('repositorio de logros', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('guarda, ordena y filtra logros por perfil ignorando registros heredados', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });

    const achievement: Achievement = {
      id: achievementId(ana.id, 'h1', 7),
      profileId: ana.id,
      habitId: 'h1',
      key: achievementKey(7),
      thresholdDays: 7,
      unlockedAt: '2026-12-21T10:00:00.000Z',
    };
    await insertAchievements([
      achievement,
      {
        ...achievement,
        id: achievementId(ana.id, 'h1', 3),
        key: achievementKey(3),
        thresholdDays: 3,
        unlockedAt: '2026-12-17T10:00:00.000Z',
      },
      {
        ...achievement,
        id: achievementId(luis.id, 'h2', 3),
        profileId: luis.id,
        habitId: 'h2',
        key: achievementKey(3),
        thresholdDays: 3,
      },
    ]);
    await putRecord('achievements', { id: 'legacy', profileId: ana.id, key: 'streak-3' });

    const anaAchievements = await selectAchievementsByProfile(ana.id);
    expect(anaAchievements.map((item) => item.thresholdDays)).toEqual([3, 7]);
    expect(anaAchievements.every((item) => item.profileId === ana.id)).toBe(true);

    const luisAchievements = await selectAchievementsByProfile(luis.id);
    expect(luisAchievements).toHaveLength(1);
    expect(luisAchievements[0].habitId).toBe('h2');
  });

  it('elimina los logros de un hábito al eliminarlo sin tocar los de otros hábitos', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const leer = await createHabit(ana.id, {
      name: 'Leer',
      kind: 'build',
      icon: 'book',
      tone: 'blue',
      frequency: { type: 'daily' },
      target: { quantity: 20, unit: 'páginas' },
    });
    const correr = await createHabit(ana.id, {
      name: 'Correr',
      kind: 'build',
      icon: 'run',
      tone: 'emerald',
      frequency: { type: 'daily' },
      target: { quantity: 5, unit: 'km' },
    });

    const base = {
      profileId: ana.id,
      unlockedAt: '2026-12-21T10:00:00.000Z',
    } as const;
    await insertAchievements([
      {
        ...base,
        id: achievementId(ana.id, leer.id, 3),
        habitId: leer.id,
        key: achievementKey(3),
        thresholdDays: 3,
      },
      {
        ...base,
        id: achievementId(ana.id, correr.id, 3),
        habitId: correr.id,
        key: achievementKey(3),
        thresholdDays: 3,
      },
    ]);

    await deleteHabit(leer.id);

    const stored = await getAllByIndex<Achievement>('achievements', 'by-profile', ana.id);
    expect(stored).toHaveLength(1);
    expect(stored[0].habitId).toBe(correr.id);
  });
});
