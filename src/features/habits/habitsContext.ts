import { createContext } from 'react';
import type { Habit, HabitEntry, HabitInput } from './types';

export type HabitsStatus = 'loading' | 'ready' | 'error';

export interface ToggleCompletionResult {
  completed: boolean;
  entry: HabitEntry | null;
}

export interface HabitsContextValue {
  /** Todos los hábitos del perfil activo (activos y archivados). */
  habits: Habit[];
  activeHabits: Habit[];
  archivedHabits: Habit[];
  /** Registros de cumplimiento y recaídas del perfil activo. */
  entries: HabitEntry[];
  status: HabitsStatus;
  error: string | null;
  createHabit: (input: HabitInput) => Promise<Habit>;
  updateHabit: (id: string, input: HabitInput) => Promise<Habit>;
  archiveHabit: (id: string) => Promise<Habit>;
  restoreHabit: (id: string) => Promise<Habit>;
  deleteHabit: (id: string) => Promise<void>;
  /** Marca o desmarca el día como completado. Devuelve el estado resultante. */
  toggleCompletion: (habitId: string, date: string) => Promise<ToggleCompletionResult>;
  recordRelapse: (habitId: string, date: string, note?: string) => Promise<HabitEntry>;
  undoRelapse: (habitId: string, date: string) => Promise<void>;
  reload: () => void;
}

export const HabitsContext = createContext<HabitsContextValue | null>(null);
