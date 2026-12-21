import { createContext } from 'react';
import type { Achievement } from './types';

export type AchievementsStatus = 'loading' | 'ready' | 'error';

export interface AchievementsContextValue {
  /** Logros guardados del perfil activo, asociados a sus hábitos actuales. */
  achievements: Achievement[];
  status: AchievementsStatus;
  error: string | null;
  reload: () => void;
}

export const AchievementsContext = createContext<AchievementsContextValue | null>(null);
