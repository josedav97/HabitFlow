import { isValidDateKey } from '@/core/utils/date';
import { createId } from '@/core/utils/id';
import { selectProfileById } from '@/features/profiles/profileRepository';
import {
  deleteEntryById,
  deleteHabitWithEntries,
  selectEntriesByProfile,
  selectEntryById,
  selectHabitById,
  selectHabitsByProfile,
  sortHabits,
  upsertEntry,
  upsertHabit,
} from './habitRepository';
import {
  hasHabitErrors,
  habitNameKey,
  normalizeHabitInput,
  validateHabitInput,
} from './habitValidation';
import {
  HABIT_RELAPSE_NOTE_MAX_LENGTH,
  type Habit,
  type HabitEntry,
  type HabitFieldErrors,
  type HabitInput,
} from './types';

export type HabitErrorCode = 'VALIDATION' | 'DUPLICATE_NAME' | 'NOT_FOUND' | 'ARCHIVED';

export class HabitServiceError extends Error {
  readonly code: HabitErrorCode;
  readonly fieldErrors: HabitFieldErrors;

  constructor(code: HabitErrorCode, message: string, fieldErrors: HabitFieldErrors = {}) {
    super(message);
    this.name = 'HabitServiceError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function habitEntryId(habitId: string, date: string): string {
  return `${habitId}:${date}`;
}

function assertValidInput(input: HabitInput): void {
  const fieldErrors = validateHabitInput(input);
  if (hasHabitErrors(fieldErrors)) {
    throw new HabitServiceError('VALIDATION', 'Revisa los campos marcados.', fieldErrors);
  }
}

function duplicateNameError(): HabitServiceError {
  return new HabitServiceError(
    'DUPLICATE_NAME',
    'Ya existe un hábito con ese nombre en este perfil.',
    { name: 'Ya existe un hábito con ese nombre en este perfil.' },
  );
}

function assertValidDate(date: string): void {
  if (!isValidDateKey(date)) {
    throw new HabitServiceError('VALIDATION', 'La fecha del registro no es válida.');
  }
}

async function requireHabit(id: string): Promise<Habit> {
  const habit = await selectHabitById(id);
  if (!habit) {
    throw new HabitServiceError('NOT_FOUND', 'El hábito que buscas ya no existe.');
  }
  return habit;
}

function assertHabitActive(habit: Habit): void {
  if (habit.status === 'archived') {
    throw new HabitServiceError(
      'ARCHIVED',
      'No se pueden registrar hábitos archivados. Reactívalo primero.',
    );
  }
}

async function assertUniqueName(
  profileId: string,
  nameKey: string,
  ignoreId?: string,
): Promise<void> {
  const habits = await selectHabitsByProfile(profileId);
  if (habits.some((habit) => habit.nameKey === nameKey && habit.id !== ignoreId)) {
    throw duplicateNameError();
  }
}

export async function listHabits(profileId: string): Promise<Habit[]> {
  return selectHabitsByProfile(profileId);
}

export async function listEntries(profileId: string): Promise<HabitEntry[]> {
  return selectEntriesByProfile(profileId);
}

export async function getHabitEntry(
  habitId: string,
  date: string,
): Promise<HabitEntry | undefined> {
  return selectEntryById(habitEntryId(habitId, date));
}

export async function createHabit(profileId: string, input: HabitInput): Promise<Habit> {
  const profile = await selectProfileById(profileId);
  if (!profile) {
    throw new HabitServiceError('NOT_FOUND', 'El perfil activo ya no existe.');
  }

  const normalized = normalizeHabitInput(input);
  assertValidInput(normalized);

  const nameKey = habitNameKey(normalized.name);
  await assertUniqueName(profileId, nameKey);

  const now = new Date().toISOString();
  const habit: Habit = {
    id: createId(),
    profileId,
    name: normalized.name,
    nameKey,
    kind: normalized.kind,
    icon: normalized.icon,
    tone: normalized.tone,
    frequency: normalized.frequency,
    target: normalized.target,
    status: 'active',
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await upsertHabit(habit);
  return habit;
}

export async function updateHabit(id: string, input: HabitInput): Promise<Habit> {
  const normalized = normalizeHabitInput(input);
  assertValidInput(normalized);

  const existing = await requireHabit(id);
  const nameKey = habitNameKey(normalized.name);
  await assertUniqueName(existing.profileId, nameKey, id);

  const updated: Habit = {
    ...existing,
    name: normalized.name,
    nameKey,
    kind: normalized.kind,
    icon: normalized.icon,
    tone: normalized.tone,
    frequency: normalized.frequency,
    target: normalized.target,
    updatedAt: new Date().toISOString(),
  };

  await upsertHabit(updated);
  return updated;
}

export async function archiveHabit(id: string): Promise<Habit> {
  const existing = await requireHabit(id);
  if (existing.status === 'archived') return existing;

  const now = new Date().toISOString();
  const archived: Habit = {
    ...existing,
    status: 'archived',
    archivedAt: now,
    updatedAt: now,
  };
  await upsertHabit(archived);
  return archived;
}

export async function restoreHabit(id: string): Promise<Habit> {
  const existing = await requireHabit(id);
  if (existing.status === 'active') return existing;

  const restored: Habit = {
    ...existing,
    status: 'active',
    archivedAt: null,
    updatedAt: new Date().toISOString(),
  };
  await upsertHabit(restored);
  return restored;
}

export async function deleteHabit(id: string): Promise<void> {
  const deleted = await deleteHabitWithEntries(id);
  if (!deleted) {
    throw new HabitServiceError('NOT_FOUND', 'El hábito que intentas eliminar ya no existe.');
  }
}

function buildCompletedEntry(habit: Habit, date: string, existing?: HabitEntry): HabitEntry {
  const now = new Date().toISOString();
  return {
    id: habitEntryId(habit.id, date),
    profileId: habit.profileId,
    habitId: habit.id,
    date,
    status: 'completed',
    count: habit.kind === 'build' ? (habit.target?.quantity ?? 1) : 1,
    note: null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

/** Marca el día como completado (idempotente; sustituye una recaída si existía). */
export async function completeHabit(habitId: string, date: string): Promise<HabitEntry> {
  assertValidDate(date);
  const habit = await requireHabit(habitId);
  assertHabitActive(habit);

  const existing = await selectEntryById(habitEntryId(habitId, date));
  if (existing?.status === 'completed') return existing;

  const entry = buildCompletedEntry(habit, date, existing);
  await upsertEntry(entry);
  return entry;
}

/** Quita la marca de completado del día. No elimina una recaída. */
export async function clearHabitCompletion(habitId: string, date: string): Promise<void> {
  assertValidDate(date);
  const existing = await selectEntryById(habitEntryId(habitId, date));
  if (existing?.status === 'completed') {
    await deleteEntryById(existing.id);
  }
}

/** Alterna el cumplimiento diario: si estaba hecho lo quita; si no, lo marca. */
export async function toggleHabitCompletion(
  habitId: string,
  date: string,
): Promise<{ completed: boolean; entry: HabitEntry | null }> {
  assertValidDate(date);
  const habit = await requireHabit(habitId);
  assertHabitActive(habit);

  const existing = await selectEntryById(habitEntryId(habitId, date));
  if (existing?.status === 'completed') {
    await deleteEntryById(existing.id);
    return { completed: false, entry: null };
  }

  const entry = buildCompletedEntry(habit, date, existing);
  await upsertEntry(entry);
  return { completed: true, entry };
}

/** Registra una recaída en un hábito a abandonar, con nota opcional. */
export async function recordRelapse(
  habitId: string,
  date: string,
  note?: string,
): Promise<HabitEntry> {
  assertValidDate(date);
  const habit = await requireHabit(habitId);
  if (habit.kind !== 'quit') {
    throw new HabitServiceError(
      'VALIDATION',
      'Solo los hábitos a abandonar pueden registrar recaídas.',
    );
  }
  assertHabitActive(habit);

  const trimmedNote = note?.trim() ?? '';
  if (trimmedNote.length > HABIT_RELAPSE_NOTE_MAX_LENGTH) {
    throw new HabitServiceError(
      'VALIDATION',
      `La nota no puede superar los ${HABIT_RELAPSE_NOTE_MAX_LENGTH} caracteres.`,
    );
  }

  const existing = await selectEntryById(habitEntryId(habitId, date));
  const now = new Date().toISOString();
  const entry: HabitEntry = {
    id: habitEntryId(habitId, date),
    profileId: habit.profileId,
    habitId,
    date,
    status: 'relapse',
    count: 0,
    note: trimmedNote || null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await upsertEntry(entry);
  return entry;
}

/** Deshace la recaída registrada ese día (no toca un día limpio). */
export async function undoRelapse(habitId: string, date: string): Promise<void> {
  assertValidDate(date);
  const existing = await selectEntryById(habitEntryId(habitId, date));
  if (existing?.status === 'relapse') {
    await deleteEntryById(existing.id);
  }
}

/** Reexporta el orden estable de hábitos para el proveedor de estado. */
export { sortHabits };
