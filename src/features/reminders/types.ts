/** Hora local del recordatorio diario en formato `HH:MM` (24 h). */
export const DEFAULT_REMINDER_TIME = '20:00';

/** Frecuencia con la que se comprueba si toca lanzar el recordatorio. */
export const REMINDER_CHECK_INTERVAL_MS = 15_000;

export interface ReminderSettings {
  profileId: string;
  enabled: boolean;
  /** Hora local `HH:MM` en formato de 24 horas. */
  time: string;
  /** Último día local (`YYYY-MM-DD`) en que se envió el recordatorio. */
  lastNotifiedDate: string | null;
  updatedAt: string;
}

export interface ReminderInput {
  enabled: boolean;
  time: string;
}
