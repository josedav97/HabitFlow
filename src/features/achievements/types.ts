/** Umbrales de días seguidos que desbloquean una insignia. */
export const STREAK_THRESHOLDS = [3, 7, 14, 30, 60, 90, 180, 365] as const;

export type StreakThreshold = (typeof STREAK_THRESHOLDS)[number];

export interface Achievement {
  /** Identificador determinista: un logro por perfil, hábito y umbral. */
  id: string;
  profileId: string;
  habitId: string;
  /** Clave del logro dentro del perfil (`streak:<días>`). */
  key: string;
  thresholdDays: StreakThreshold;
  /** Momento ISO en que se desbloqueó por primera vez. */
  unlockedAt: string;
}

export function isStreakThreshold(value: unknown): value is StreakThreshold {
  return (
    typeof value === 'number' &&
    (STREAK_THRESHOLDS as readonly number[]).includes(value)
  );
}
