import { createContext } from 'react';
import type { NotificationPermissionState } from './notificationService';
import type { ReminderInput, ReminderSettings } from './types';

export type RemindersStatus = 'loading' | 'ready' | 'error';

export interface RemindersContextValue {
  /** Ajustes del recordatorio del perfil activo; `null` si no hay perfil. */
  settings: ReminderSettings | null;
  status: RemindersStatus;
  error: string | null;
  permission: NotificationPermissionState;
  saveSettings: (input: ReminderInput) => Promise<ReminderSettings>;
  requestPermission: () => Promise<NotificationPermissionState>;
  refreshPermission: () => void;
  reload: () => void;
}

export const RemindersContext = createContext<RemindersContextValue | null>(null);
