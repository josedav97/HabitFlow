import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useToast } from '@/components/ui/toast/useToast';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';
import { useProfiles } from '@/features/profiles/useProfiles';
import { AchievementsContext, type AchievementsContextValue, type AchievementsStatus } from './achievementsContext';
import { getStreakBadge } from './achievementCatalog';
import { findMissingAchievements } from './achievementLogic';
import { insertAchievements, selectAchievementsByProfile } from './achievementRepository';
import type { Achievement } from './types';

interface AchievementsSnapshot {
  profileId: string;
  revision: number;
  achievements: Achievement[];
}

interface AchievementsError {
  profileId: string;
  message: string;
}

const EMPTY_ACHIEVEMENTS: Achievement[] = [];

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.';
}

/**
 * Carga los logros del perfil activo y los evalúa cada vez que cambian los
 * hábitos o sus registros. Los logros nuevos se guardan en IndexedDB y se
 * notifican una sola vez; la sincronización inicial es silenciosa para no
 * interrumpir al abrir la app.
 */
export function AchievementsProvider({ children }: { children: ReactNode }) {
  const { activeProfile, revision } = useProfiles();
  const { habits, entries, status: habitsStatus } = useHabits();
  const { notify } = useToast();
  const today = useToday();
  const profileId = activeProfile?.id ?? null;

  const [snapshot, setSnapshot] = useState<AchievementsSnapshot | null>(null);
  const [error, setError] = useState<AchievementsError | null>(null);
  const [attempt, setAttempt] = useState(0);

  const syncedProfileRef = useRef<string | null>(null);
  const processedKeysRef = useRef(new Set<string>());
  const activeProfileIdRef = useRef<string | null>(profileId);

  useEffect(() => {
    activeProfileIdRef.current = profileId;
  }, [profileId]);

  useEffect(() => {
    syncedProfileRef.current = null;
    processedKeysRef.current = new Set();
  }, [profileId, revision]);

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    selectAchievementsByProfile(profileId).then(
      (achievements) => {
        if (cancelled) return;
        setSnapshot({ profileId, revision, achievements });
        setError(null);
      },
      (cause: unknown) => {
        if (cancelled) return;
        setError({ profileId, message: toErrorMessage(cause) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [profileId, attempt, revision]);

  const profileError = profileId && error?.profileId === profileId ? error.message : null;
  const profileAchievements =
    profileId && snapshot?.profileId === profileId && snapshot.revision === revision
      ? snapshot.achievements
      : null;
  const status: AchievementsStatus =
    profileId === null ? 'ready' : profileError ? 'error' : profileAchievements ? 'ready' : 'loading';

  const habitIds = useMemo(() => new Set(habits.map((habit) => habit.id)), [habits]);
  const visibleAchievements = useMemo(() => {
    if (!profileAchievements) return EMPTY_ACHIEVEMENTS;
    return profileAchievements.filter((achievement) => habitIds.has(achievement.habitId));
  }, [profileAchievements, habitIds]);

  const reload = useCallback(() => {
    setError(null);
    setAttempt((previous) => previous + 1);
  }, []);

  useEffect(() => {
    if (
      !profileId ||
      habitsStatus !== 'ready' ||
      status !== 'ready' ||
      !profileAchievements
    ) {
      return;
    }

    const missing = findMissingAchievements({
      profileId,
      habits,
      entries,
      existing: profileAchievements,
      todayKey: today,
      unlockedAt: new Date().toISOString(),
    }).filter((achievement) => !processedKeysRef.current.has(achievement.id));

    if (missing.length === 0) {
      if (syncedProfileRef.current !== profileId) syncedProfileRef.current = profileId;
      return;
    }

    const isInitialSync = syncedProfileRef.current !== profileId;
    syncedProfileRef.current = profileId;
    for (const achievement of missing) processedKeysRef.current.add(achievement.id);

    void insertAchievements(missing).then(
      () => {
        if (activeProfileIdRef.current !== profileId) return;
        setSnapshot((previous) => {
          if (!previous || previous.profileId !== profileId) return previous;
          const known = new Set(previous.achievements.map((achievement) => achievement.id));
          const next = [
            ...previous.achievements,
            ...missing.filter((achievement) => !known.has(achievement.id)),
          ];
          return { ...previous, achievements: next };
        });

        if (isInitialSync) return;
        const habitNames = new Map(habits.map((habit) => [habit.id, habit.name]));
        for (const achievement of missing) {
          const badge = getStreakBadge(achievement.thresholdDays);
          const habitName = habitNames.get(achievement.habitId);
          if (!badge || !habitName) continue;
          notify(
            `¡Logro desbloqueado! «${habitName}»: ${badge.title} (${badge.days} días seguidos).`,
          );
        }
      },
      () => {
        for (const achievement of missing) processedKeysRef.current.delete(achievement.id);
        if (activeProfileIdRef.current !== profileId) return;
        notify('No se pudieron guardar los nuevos logros. Inténtalo de nuevo.', {
          tone: 'error',
        });
      },
    );
  }, [profileId, habitsStatus, status, profileAchievements, habits, entries, today, notify]);

  const achievements = status === 'ready' ? visibleAchievements : EMPTY_ACHIEVEMENTS;

  const value = useMemo<AchievementsContextValue>(
    () => ({
      achievements,
      status,
      error: profileError,
      reload,
    }),
    [achievements, status, profileError, reload],
  );

  return <AchievementsContext.Provider value={value}>{children}</AchievementsContext.Provider>;
}
