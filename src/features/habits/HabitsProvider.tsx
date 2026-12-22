import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useProfiles } from '@/features/profiles/useProfiles';
import {
  HabitsContext,
  type HabitsContextValue,
  type HabitsStatus,
} from './habitsContext';
import { sortHabits } from './habitRepository';
import {
  archiveHabit as archiveHabitService,
  createHabit as createHabitService,
  deleteHabit as deleteHabitService,
  listEntries,
  listHabits,
  recordRelapse as recordRelapseService,
  restoreHabit as restoreHabitService,
  toggleHabitCompletion,
  undoRelapse as undoRelapseService,
  updateHabit as updateHabitService,
} from './habitService';
import type { Habit, HabitEntry, HabitInput } from './types';

interface HabitsData {
  profileId: string;
  habits: Habit[];
  entries: HabitEntry[];
}

interface HabitsError {
  profileId: string;
  message: string;
}

const EMPTY_HABITS: Habit[] = [];
const EMPTY_ENTRIES: HabitEntry[] = [];

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.';
}

/**
 * Carga los hábitos y registros del perfil activo desde IndexedDB y los
 * mantiene sincronizados tras cada acción. Al cambiar de perfil se vuelve a
 * cargar todo para garantizar el aislamiento de datos.
 */
export function HabitsProvider({ children }: { children: ReactNode }) {
  const { activeProfile, revision } = useProfiles();
  const profileId = activeProfile?.id ?? null;

  const [data, setData] = useState<HabitsData | null>(null);
  const [error, setError] = useState<HabitsError | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;

    Promise.all([listHabits(profileId), listEntries(profileId)]).then(
      ([habits, entries]) => {
        if (cancelled) return;
        setData({ profileId, habits, entries });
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

  const profileError =
    profileId && error?.profileId === profileId ? error.message : null;
  const profileData = profileId && data?.profileId === profileId ? data : null;
  const status: HabitsStatus =
    profileId === null ? 'ready' : profileError ? 'error' : profileData ? 'ready' : 'loading';

  const habits = status === 'ready' && profileData ? profileData.habits : EMPTY_HABITS;
  const entries = status === 'ready' && profileData ? profileData.entries : EMPTY_ENTRIES;

  const activeHabits = useMemo(
    () => habits.filter((habit) => habit.status === 'active'),
    [habits],
  );
  const archivedHabits = useMemo(
    () =>
      habits
        .filter((habit) => habit.status === 'archived')
        .sort(
          (a, b) =>
            (b.archivedAt ?? '').localeCompare(a.archivedAt ?? '') ||
            a.name.localeCompare(b.name, 'es'),
        ),
    [habits],
  );

  const reload = useCallback(() => {
    setError(null);
    setAttempt((previous) => previous + 1);
  }, []);

  const requireProfileId = useCallback((): string => {
    if (!profileId) {
      throw new Error('No hay un perfil activo.');
    }
    return profileId;
  }, [profileId]);

  const upsertHabitInState = useCallback((targetProfileId: string, habit: Habit) => {
    setData((previous) => {
      if (!previous || previous.profileId !== targetProfileId) return previous;
      const exists = previous.habits.some((item) => item.id === habit.id);
      const nextHabits = exists
        ? previous.habits.map((item) => (item.id === habit.id ? habit : item))
        : [...previous.habits, habit];
      return { ...previous, habits: sortHabits(nextHabits) };
    });
  }, []);

  const upsertEntryInState = useCallback((targetProfileId: string, entry: HabitEntry) => {
    setData((previous) => {
      if (!previous || previous.profileId !== targetProfileId) return previous;
      const nextEntries = previous.entries.filter(
        (item) => !(item.habitId === entry.habitId && item.date === entry.date),
      );
      nextEntries.push(entry);
      return { ...previous, entries: nextEntries };
    });
  }, []);

  const removeEntryFromState = useCallback(
    (targetProfileId: string, habitId: string, date: string) => {
      setData((previous) => {
        if (!previous || previous.profileId !== targetProfileId) return previous;
        return {
          ...previous,
          entries: previous.entries.filter(
            (item) => !(item.habitId === habitId && item.date === date),
          ),
        };
      });
    },
    [],
  );

  const createHabit = useCallback<HabitsContextValue['createHabit']>(
    async (input: HabitInput) => {
      const targetProfileId = requireProfileId();
      const habit = await createHabitService(targetProfileId, input);
      upsertHabitInState(targetProfileId, habit);
      return habit;
    },
    [requireProfileId, upsertHabitInState],
  );

  const updateHabit = useCallback<HabitsContextValue['updateHabit']>(
    async (id, input) => {
      const targetProfileId = requireProfileId();
      const habit = await updateHabitService(id, input);
      upsertHabitInState(targetProfileId, habit);
      return habit;
    },
    [requireProfileId, upsertHabitInState],
  );

  const archiveHabit = useCallback<HabitsContextValue['archiveHabit']>(
    async (id) => {
      const targetProfileId = requireProfileId();
      const habit = await archiveHabitService(id);
      upsertHabitInState(targetProfileId, habit);
      return habit;
    },
    [requireProfileId, upsertHabitInState],
  );

  const restoreHabit = useCallback<HabitsContextValue['restoreHabit']>(
    async (id) => {
      const targetProfileId = requireProfileId();
      const habit = await restoreHabitService(id);
      upsertHabitInState(targetProfileId, habit);
      return habit;
    },
    [requireProfileId, upsertHabitInState],
  );

  const deleteHabit = useCallback<HabitsContextValue['deleteHabit']>(
    async (id) => {
      const targetProfileId = requireProfileId();
      await deleteHabitService(id);
      setData((previous) => {
        if (!previous || previous.profileId !== targetProfileId) return previous;
        return {
          ...previous,
          habits: previous.habits.filter((habit) => habit.id !== id),
          entries: previous.entries.filter((entry) => entry.habitId !== id),
        };
      });
    },
    [requireProfileId],
  );

  const toggleCompletion = useCallback<HabitsContextValue['toggleCompletion']>(
    async (habitId, date) => {
      const targetProfileId = requireProfileId();
      const result = await toggleHabitCompletion(habitId, date);
      if (result.entry) {
        upsertEntryInState(targetProfileId, result.entry);
      } else {
        removeEntryFromState(targetProfileId, habitId, date);
      }
      return result;
    },
    [requireProfileId, upsertEntryInState, removeEntryFromState],
  );

  const recordRelapse = useCallback<HabitsContextValue['recordRelapse']>(
    async (habitId, date, note) => {
      const targetProfileId = requireProfileId();
      const entry = await recordRelapseService(habitId, date, note);
      upsertEntryInState(targetProfileId, entry);
      return entry;
    },
    [requireProfileId, upsertEntryInState],
  );

  const undoRelapse = useCallback<HabitsContextValue['undoRelapse']>(
    async (habitId, date) => {
      const targetProfileId = requireProfileId();
      await undoRelapseService(habitId, date);
      removeEntryFromState(targetProfileId, habitId, date);
    },
    [requireProfileId, removeEntryFromState],
  );

  const value = useMemo<HabitsContextValue>(
    () => ({
      habits,
      activeHabits,
      archivedHabits,
      entries,
      status,
      error: profileError,
      createHabit,
      updateHabit,
      archiveHabit,
      restoreHabit,
      deleteHabit,
      toggleCompletion,
      recordRelapse,
      undoRelapse,
      reload,
    }),
    [
      habits,
      activeHabits,
      archivedHabits,
      entries,
      status,
      profileError,
      createHabit,
      updateHabit,
      archiveHabit,
      restoreHabit,
      deleteHabit,
      toggleCompletion,
      recordRelapse,
      undoRelapse,
      reload,
    ],
  );

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}
