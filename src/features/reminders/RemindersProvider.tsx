import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toDateKey } from '@/core/utils/date';
import { useHabits } from '@/features/habits/useHabits';
import { useProfiles } from '@/features/profiles/useProfiles';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showHabitNotification,
  type NotificationPermissionState,
} from './notificationService';
import { buildReminderNotification, isReminderDue } from './reminderLogic';
import {
  getReminderSettings,
  markReminderNotified,
  saveReminderSettings,
} from './reminderService';
import {
  RemindersContext,
  type RemindersContextValue,
  type RemindersStatus,
} from './remindersContext';
import { REMINDER_CHECK_INTERVAL_MS, type ReminderInput, type ReminderSettings } from './types';

interface ReminderSnapshot {
  profileId: string;
  revision: number;
  settings: ReminderSettings;
}

interface ReminderError {
  profileId: string;
  message: string;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.';
}

/**
 * Carga los ajustes de recordatorio del perfil activo y comprueba
 * periódicamente si toca lanzar la notificación diaria. El aviso solo se
 * muestra si el navegador tiene permiso y mientras la aplicación está abierta.
 */
export function RemindersProvider({ children }: { children: ReactNode }) {
  const { activeProfile, revision } = useProfiles();
  const { habits, entries, status: habitsStatus } = useHabits();
  const profileId = activeProfile?.id ?? null;

  const [snapshot, setSnapshot] = useState<ReminderSnapshot | null>(null);
  const [error, setError] = useState<ReminderError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission(),
  );

  const activeProfileIdRef = useRef<string | null>(profileId);
  useEffect(() => {
    activeProfileIdRef.current = profileId;
  }, [profileId]);

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;

    getReminderSettings(profileId).then(
      (settings) => {
        if (cancelled) return;
        setSnapshot({ profileId, revision, settings });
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

  // Mantiene el estado del permiso al día si cambia desde los ajustes del sitio.
  useEffect(() => {
    const refresh = () => setPermission(getNotificationPermission());
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const profileError = profileId && error?.profileId === profileId ? error.message : null;
  const profileSettings =
    profileId && snapshot?.profileId === profileId && snapshot.revision === revision
      ? snapshot.settings
      : null;
  const status: RemindersStatus =
    profileId === null ? 'ready' : profileError ? 'error' : profileSettings ? 'ready' : 'loading';

  const settings = status === 'ready' ? profileSettings : null;

  const reload = useCallback(() => {
    setError(null);
    setAttempt((previous) => previous + 1);
  }, []);

  const refreshPermission = useCallback(() => {
    setPermission(getNotificationPermission());
  }, []);

  const requestPermission = useCallback(async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    return result;
  }, []);

  const saveSettings = useCallback<RemindersContextValue['saveSettings']>(
    async (input: ReminderInput) => {
      if (!profileId) {
        throw new Error('No hay un perfil activo.');
      }
      const saved = await saveReminderSettings(profileId, input);
      if (activeProfileIdRef.current === profileId) {
        setSnapshot({ profileId, revision, settings: saved });
        setError(null);
      }
      return saved;
    },
    [profileId, revision],
  );

  // Comprobación periódica del recordatorio diario.
  useEffect(() => {
    if (
      !profileId ||
      !settings ||
      !settings.enabled ||
      permission !== 'granted' ||
      habitsStatus !== 'ready'
    ) {
      return;
    }

    let cancelled = false;
    let checking = false;

    const check = async () => {
      if (cancelled || checking) return;
      const now = new Date();
      const todayKey = toDateKey(now);
      if (!isReminderDue(settings, now, todayKey)) return;

      checking = true;
      try {
        const content = buildReminderNotification(habits, entries, todayKey);
        if (content) {
          const shown = await showHabitNotification(content);
          if (!shown) return;
        }
        const updated = await markReminderNotified(profileId, todayKey);
        if (cancelled) return;
        setSnapshot((previous) =>
          previous && previous.profileId === profileId
            ? { ...previous, settings: updated }
            : previous,
        );
      } catch {
        // Se reintentará en la siguiente comprobación.
      } finally {
        checking = false;
      }
    };

    void check();
    const timer = window.setInterval(() => void check(), REMINDER_CHECK_INTERVAL_MS);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [profileId, settings, permission, habits, entries, habitsStatus]);

  const value = useMemo<RemindersContextValue>(
    () => ({
      settings,
      status,
      error: profileError,
      permission,
      saveSettings,
      requestPermission,
      refreshPermission,
      reload,
    }),
    [
      settings,
      status,
      profileError,
      permission,
      saveSettings,
      requestPermission,
      refreshPermission,
      reload,
    ],
  );

  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
}
