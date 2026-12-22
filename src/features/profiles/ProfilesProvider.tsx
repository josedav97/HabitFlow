import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadPreferences, savePreferences } from '@/core/storage/preferences';
import { ProfilesContext, type ProfilesContextValue, type ProfilesStatus } from './profilesContext';
import {
  createProfile as createProfileService,
  deleteProfile as deleteProfileService,
  listProfiles,
  updateProfile as updateProfileService,
} from './profileService';
import type { Profile, ProfileInput } from './types';

interface ProfilesSnapshot {
  profiles: Profile[];
  activeProfileId: string | null;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.';
}

/**
 * Lee los perfiles de IndexedDB y resuelve cuál debe ser el perfil activo:
 * el guardado en localStorage si sigue existiendo; si no, el primero disponible.
 */
async function readProfilesSnapshot(): Promise<ProfilesSnapshot> {
  const profiles = await listProfiles();
  const storedId = loadPreferences().activeProfileId;
  const activeProfileId =
    profiles.find((profile) => profile.id === storedId)?.id ?? profiles[0]?.id ?? null;

  if (storedId !== activeProfileId) {
    savePreferences({ activeProfileId });
  }

  return { profiles, activeProfileId };
}

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [status, setStatus] = useState<ProfilesStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const activateProfile = useCallback((id: string | null) => {
    setActiveProfileId(id);
    savePreferences({ activeProfileId: id });
  }, []);

  const applySnapshot = useCallback((snapshot: ProfilesSnapshot) => {
    setProfiles(snapshot.profiles);
    setActiveProfileId(snapshot.activeProfileId);
    setStatus('ready');
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    readProfilesSnapshot().then(
      (snapshot) => {
        if (!cancelled) applySnapshot(snapshot);
      },
      (cause: unknown) => {
        if (cancelled) return;
        setError(toErrorMessage(cause));
        setStatus('error');
      },
    );

    return () => {
      cancelled = true;
    };
  }, [applySnapshot]);

  const reload = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      applySnapshot(await readProfilesSnapshot());
      setRevision((previous) => previous + 1);
    } catch (cause) {
      setError(toErrorMessage(cause));
      setStatus('error');
    }
  }, [applySnapshot]);

  const createProfile = useCallback<ProfilesContextValue['createProfile']>(
    async (input: ProfileInput, options) => {
      const profile = await createProfileService(input);
      const shouldActivate = options?.activate ?? profiles.length === 0;

      setProfiles((previous) =>
        previous.some((item) => item.id === profile.id) ? previous : [...previous, profile],
      );
      if (shouldActivate) activateProfile(profile.id);
      return profile;
    },
    [profiles.length, activateProfile],
  );

  const updateProfile = useCallback<ProfilesContextValue['updateProfile']>(
    async (id, input) => {
      const updated = await updateProfileService(id, input);
      setProfiles((previous) =>
        previous.map((profile) => (profile.id === id ? updated : profile)),
      );
      return updated;
    },
    [],
  );

  const deleteProfile = useCallback<ProfilesContextValue['deleteProfile']>(
    async (id) => {
      await deleteProfileService(id);
      const remaining = profiles.filter((profile) => profile.id !== id);
      setProfiles(remaining);
      if (activeProfileId === id) {
        activateProfile(remaining[0]?.id ?? null);
      }
    },
    [profiles, activeProfileId, activateProfile],
  );

  const switchProfile = useCallback<ProfilesContextValue['switchProfile']>(
    (id) => {
      if (!profiles.some((profile) => profile.id === id)) return;
      activateProfile(id);
    },
    [profiles, activateProfile],
  );

  const activeProfile = useMemo(
    () => profiles.find((profile) => profile.id === activeProfileId) ?? null,
    [profiles, activeProfileId],
  );

  const value = useMemo<ProfilesContextValue>(
    () => ({
      profiles,
      activeProfile,
      status,
      error,
      createProfile,
      updateProfile,
      deleteProfile,
      switchProfile,
      reload,
      revision,
    }),
    [
      profiles,
      activeProfile,
      status,
      error,
      createProfile,
      updateProfile,
      deleteProfile,
      switchProfile,
      reload,
      revision,
    ],
  );

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
}
