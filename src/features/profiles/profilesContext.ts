import { createContext } from 'react';
import type { Profile, ProfileInput } from './types';

export type ProfilesStatus = 'loading' | 'ready' | 'error';

export interface ProfilesContextValue {
  profiles: Profile[];
  activeProfile: Profile | null;
  status: ProfilesStatus;
  error: string | null;
  /** Crea un perfil. Se activa automáticamente si es el primero o si `activate` es `true`. */
  createProfile: (input: ProfileInput, options?: { activate?: boolean }) => Promise<Profile>;
  updateProfile: (id: string, input: ProfileInput) => Promise<Profile>;
  /** Elimina el perfil y todos sus datos. Si era el activo, activa el siguiente disponible. */
  deleteProfile: (id: string) => Promise<void>;
  switchProfile: (id: string) => void;
  /** Recarga perfiles y datos derivados; incrementa `revision` para refrescar el resto. */
  reload: () => Promise<void>;
  /** Cambia cada vez que se recarga o importa datos para forzar recargas. */
  revision: number;
}

export const ProfilesContext = createContext<ProfilesContextValue | null>(null);
