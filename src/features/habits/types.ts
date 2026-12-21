import type { IsoWeekday } from '@/core/utils/date';

export const HABIT_NAME_MAX_LENGTH = 48;
export const HABIT_UNIT_MAX_LENGTH = 24;
export const HABIT_TARGET_MAX = 999;
export const HABIT_RELAPSE_NOTE_MAX_LENGTH = 280;
export const HABIT_WEEKLY_MIN = 1;
export const HABIT_WEEKLY_MAX = 7;
export const HABIT_WEEKLY_DEFAULT = 3;

export type HabitKind = 'build' | 'quit';
export type HabitStatus = 'active' | 'archived';

export const HABIT_TONES = [
  { id: 'violet', label: 'Violeta', hex: '#7c5cff' },
  { id: 'blue', label: 'Azul', hex: '#3b82f6' },
  { id: 'teal', label: 'Turquesa', hex: '#0d9488' },
  { id: 'emerald', label: 'Esmeralda', hex: '#16a34a' },
  { id: 'amber', label: 'Ámbar', hex: '#d97706' },
  { id: 'rose', label: 'Rosa', hex: '#e11d48' },
  { id: 'fuchsia', label: 'Fucsia', hex: '#c026d3' },
  { id: 'slate', label: 'Pizarra', hex: '#475569' },
] as const;

export type HabitTone = (typeof HABIT_TONES)[number];
export type HabitToneId = HabitTone['id'];

export const HABIT_ICON_IDS = [
  'target',
  'book',
  'dumbbell',
  'water',
  'run',
  'bike',
  'meditate',
  'sleep',
  'salad',
  'code',
  'language',
  'music',
  'journal',
  'sun',
  'health',
  'money',
  'screen',
  'smoke',
  'alcohol',
  'sugar',
  'nature',
  'moon',
] as const;

export type HabitIconId = (typeof HABIT_ICON_IDS)[number];

export const HABIT_ICON_LABELS: Record<HabitIconId, string> = {
  target: 'Meta',
  book: 'Lectura',
  dumbbell: 'Ejercicio',
  water: 'Hidratación',
  run: 'Correr',
  bike: 'Bicicleta',
  meditate: 'Meditación',
  sleep: 'Descanso',
  salad: 'Alimentación',
  code: 'Programar',
  language: 'Idiomas',
  music: 'Música',
  journal: 'Diario',
  sun: 'Mañana',
  health: 'Salud',
  money: 'Ahorro',
  screen: 'Pantallas',
  smoke: 'Tabaco',
  alcohol: 'Alcohol',
  sugar: 'Azúcar',
  nature: 'Naturaleza',
  moon: 'Noche',
};

export const DEFAULT_HABIT_ICON: HabitIconId = 'target';
export const DEFAULT_HABIT_TONE: HabitToneId = 'violet';

export const WEEKDAYS: ReadonlyArray<{
  value: IsoWeekday;
  short: string;
  abbr: string;
  label: string;
}> = [
  { value: 1, short: 'L', abbr: 'lun', label: 'Lunes' },
  { value: 2, short: 'M', abbr: 'mar', label: 'Martes' },
  { value: 3, short: 'X', abbr: 'mié', label: 'Miércoles' },
  { value: 4, short: 'J', abbr: 'jue', label: 'Jueves' },
  { value: 5, short: 'V', abbr: 'vie', label: 'Viernes' },
  { value: 6, short: 'S', abbr: 'sáb', label: 'Sábado' },
  { value: 7, short: 'D', abbr: 'dom', label: 'Domingo' },
];

export const DEFAULT_WEEKDAYS: readonly IsoWeekday[] = [1, 2, 3, 4, 5];

export type HabitFrequency =
  | { type: 'daily' }
  | { type: 'weekdays'; days: IsoWeekday[] }
  | { type: 'weekly'; timesPerWeek: number };

export interface HabitTarget {
  quantity: number;
  unit: string;
}

export interface Habit {
  id: string;
  profileId: string;
  name: string;
  /** Nombre normalizado en minúsculas; único dentro de cada perfil. */
  nameKey: string;
  kind: HabitKind;
  icon: HabitIconId;
  tone: HabitToneId;
  frequency: HabitFrequency;
  /** Objetivo diario (solo hábitos positivos). Los hábitos a abandonar no tienen cantidad. */
  target: HabitTarget | null;
  status: HabitStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HabitInput {
  name: string;
  kind: HabitKind;
  icon: HabitIconId;
  tone: HabitToneId;
  frequency: HabitFrequency;
  target: HabitTarget | null;
}

export type HabitField =
  | 'name'
  | 'kind'
  | 'icon'
  | 'tone'
  | 'frequency'
  | 'targetQuantity'
  | 'targetUnit';

export type HabitFieldErrors = Partial<Record<HabitField, string>>;

export type HabitEntryStatus = 'completed' | 'relapse';

export interface HabitEntry {
  /** Identificador determinista `${habitId}:${date}`: un registro por hábito y día. */
  id: string;
  profileId: string;
  habitId: string;
  /** Día local en formato `YYYY-MM-DD`. */
  date: string;
  status: HabitEntryStatus;
  /** Cantidad objetivo completada (0 en una recaída). */
  count: number;
  /** Nota opcional de una recaída. */
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export function getHabitTone(id: HabitToneId): HabitTone {
  return HABIT_TONES.find((tone) => tone.id === id) ?? HABIT_TONES[0];
}
