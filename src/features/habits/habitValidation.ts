import type { IsoWeekday } from '@/core/utils/date';
import {
  HABIT_ICON_IDS,
  HABIT_NAME_MAX_LENGTH,
  HABIT_TARGET_MAX,
  HABIT_TONES,
  HABIT_UNIT_MAX_LENGTH,
  HABIT_WEEKLY_MAX,
  HABIT_WEEKLY_MIN,
  WEEKDAYS,
  type Habit,
  type HabitEntry,
  type HabitFieldErrors,
  type HabitFrequency,
  type HabitIconId,
  type HabitInput,
  type HabitKind,
  type HabitToneId,
} from './types';

/** Elimina espacios sobrantes y colapsa espacios internos. */
export function normalizeHabitName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Clave de unicidad: sin distinguir mayúsculas ni espacios extra. */
export function habitNameKey(name: string): string {
  return normalizeHabitName(name).toLowerCase();
}

export function isHabitKind(value: unknown): value is HabitKind {
  return value === 'build' || value === 'quit';
}

export function isHabitIcon(value: unknown): value is HabitIconId {
  return typeof value === 'string' && (HABIT_ICON_IDS as readonly string[]).includes(value);
}

export function isHabitTone(value: unknown): value is HabitToneId {
  return HABIT_TONES.some((tone) => tone.id === value);
}

export function isIsoWeekday(value: unknown): value is IsoWeekday {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    WEEKDAYS.some((weekday) => weekday.value === value)
  );
}

export function normalizeWeekdays(days: readonly IsoWeekday[]): IsoWeekday[] {
  const unique = Array.from(new Set(days.filter(isIsoWeekday)));
  return unique.sort((a, b) => a - b);
}

/**
 * Normaliza la entrada antes de validarla o guardarla. Los hábitos a abandonar
 * son siempre diarios y sin objetivo de cantidad.
 */
export function normalizeHabitInput(input: HabitInput): HabitInput {
  const kind = input.kind;
  const normalizedName = normalizeHabitName(input.name);

  let frequency: HabitFrequency = { type: 'daily' };
  if (kind === 'build') {
    if (input.frequency.type === 'weekdays') {
      frequency = { type: 'weekdays', days: normalizeWeekdays(input.frequency.days) };
    } else if (input.frequency.type === 'weekly') {
      frequency = { type: 'weekly', timesPerWeek: input.frequency.timesPerWeek };
    }
  }

  const target =
    kind === 'build' && input.target
      ? { quantity: input.target.quantity, unit: input.target.unit.trim() }
      : null;

  return {
    name: normalizedName,
    kind,
    icon: input.icon,
    tone: input.tone,
    frequency,
    target,
  };
}

/** Validación compartida por la UI y el servicio (única fuente de verdad). */
export function validateHabitInput(input: HabitInput): HabitFieldErrors {
  const errors: HabitFieldErrors = {};
  const name = normalizeHabitName(input.name);

  if (!name) {
    errors.name = 'Escribe un nombre para el hábito.';
  } else if (name.length > HABIT_NAME_MAX_LENGTH) {
    errors.name = `El nombre no puede superar los ${HABIT_NAME_MAX_LENGTH} caracteres.`;
  }

  if (!isHabitKind(input.kind)) {
    errors.kind = 'Elige el tipo de hábito.';
  }

  if (!isHabitIcon(input.icon)) {
    errors.icon = 'Elige un icono de la lista.';
  }

  if (!isHabitTone(input.tone)) {
    errors.tone = 'Elige un color de la lista.';
  }

  if (input.kind === 'build') {
    const frequency = input.frequency;
    if (frequency.type === 'weekdays') {
      if (frequency.days.length === 0) {
        errors.frequency = 'Elige al menos un día de la semana.';
      } else if (!frequency.days.every(isIsoWeekday)) {
        errors.frequency = 'La frecuencia no es válida.';
      }
    } else if (frequency.type === 'weekly') {
      const times = frequency.timesPerWeek;
      if (
        !Number.isInteger(times) ||
        times < HABIT_WEEKLY_MIN ||
        times > HABIT_WEEKLY_MAX
      ) {
        errors.frequency = `Elige entre ${HABIT_WEEKLY_MIN} y ${HABIT_WEEKLY_MAX} veces por semana.`;
      }
    } else if (frequency.type !== 'daily') {
      errors.frequency = 'La frecuencia no es válida.';
    }

    const target = input.target;
    if (!target) {
      errors.targetQuantity = 'Indica un objetivo diario.';
      errors.targetUnit = 'Escribe una unidad para el objetivo.';
    } else {
      if (
        !Number.isInteger(target.quantity) ||
        target.quantity < 1 ||
        target.quantity > HABIT_TARGET_MAX
      ) {
        errors.targetQuantity = `Indica una cantidad entre 1 y ${HABIT_TARGET_MAX}.`;
      }
      const unit = target.unit.trim();
      if (!unit) {
        errors.targetUnit = 'Escribe una unidad (por ejemplo, vasos o minutos).';
      } else if (unit.length > HABIT_UNIT_MAX_LENGTH) {
        errors.targetUnit = `La unidad no puede superar los ${HABIT_UNIT_MAX_LENGTH} caracteres.`;
      }
    }
  }

  return errors;
}

export function hasHabitErrors(errors: HabitFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

function isStoredFrequency(value: unknown): value is HabitFrequency {
  if (!value || typeof value !== 'object') return false;
  const frequency = value as Record<string, unknown>;
  if (frequency.type === 'daily') return true;
  if (frequency.type === 'weekly') {
    return (
      typeof frequency.timesPerWeek === 'number' &&
      Number.isInteger(frequency.timesPerWeek) &&
      frequency.timesPerWeek >= HABIT_WEEKLY_MIN &&
      frequency.timesPerWeek <= HABIT_WEEKLY_MAX
    );
  }
  if (frequency.type === 'weekdays') {
    return (
      Array.isArray(frequency.days) &&
      frequency.days.length > 0 &&
      frequency.days.every(isIsoWeekday)
    );
  }
  return false;
}

/**
 * Comprueba que un registro de IndexedDB tiene la forma de un hábito actual.
 * Los registros heredados o incompletos (de versiones antiguas o datos de
 * prueba) se ignoran al leer para que no rompan la interfaz.
 */
export function isStoredHabit(value: unknown): value is Habit {
  if (!value || typeof value !== 'object') return false;
  const habit = value as Record<string, unknown>;
  if (
    typeof habit.id !== 'string' ||
    typeof habit.profileId !== 'string' ||
    typeof habit.name !== 'string' ||
    typeof habit.createdAt !== 'string' ||
    typeof habit.updatedAt !== 'string'
  ) {
    return false;
  }
  if (!isHabitKind(habit.kind) || !isHabitIcon(habit.icon) || !isHabitTone(habit.tone)) {
    return false;
  }
  if (habit.status !== 'active' && habit.status !== 'archived') return false;
  if (!isStoredFrequency(habit.frequency)) return false;
  if (habit.target !== null) {
    const target = habit.target as Record<string, unknown> | undefined;
    if (
      !target ||
      typeof target !== 'object' ||
      typeof target.quantity !== 'number' ||
      typeof target.unit !== 'string'
    ) {
      return false;
    }
  }
  return true;
}

/** Comprueba que un registro de cumplimiento tiene la forma esperada. */
export function isStoredEntry(value: unknown): value is HabitEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.profileId === 'string' &&
    typeof entry.habitId === 'string' &&
    typeof entry.date === 'string' &&
    (entry.status === 'completed' || entry.status === 'relapse') &&
    typeof entry.createdAt === 'string' &&
    typeof entry.updatedAt === 'string'
  );
}
