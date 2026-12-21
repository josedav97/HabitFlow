import {
  getAllByIndex,
  requestToPromise,
  withTransaction,
} from '@/core/db/database';
import { isStoredAchievement } from './achievementLogic';
import type { Achievement } from './types';

const STORE = 'achievements';

export async function selectAchievementsByProfile(profileId: string): Promise<Achievement[]> {
  const records = await getAllByIndex<unknown>(STORE, 'by-profile', profileId);
  return records
    .filter(isStoredAchievement)
    .sort(
      (a, b) =>
        a.unlockedAt.localeCompare(b.unlockedAt) || a.thresholdDays - b.thresholdDays,
    );
}

export async function insertAchievements(
  achievements: readonly Achievement[],
): Promise<void> {
  if (achievements.length === 0) return;
  await withTransaction(STORE, 'readwrite', async (transaction) => {
    const store = transaction.objectStore(STORE);
    await Promise.all(
      achievements.map((achievement) => requestToPromise(store.put(achievement))),
    );
  });
}
