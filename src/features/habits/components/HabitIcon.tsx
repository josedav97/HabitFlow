import {
  BedDouble,
  Bike,
  BookOpen,
  Brain,
  CandyOff,
  CigaretteOff,
  Code2,
  Dumbbell,
  Droplets,
  Footprints,
  HeartPulse,
  Languages,
  Leaf,
  Moon,
  Music,
  PenLine,
  PiggyBank,
  Salad,
  Smartphone,
  Sun,
  Target,
  WineOff,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/core/utils/cn';
import { getHabitTone, type HabitIconId, type HabitToneId } from '../types';

export const HABIT_ICON_COMPONENTS: Record<HabitIconId, LucideIcon> = {
  target: Target,
  book: BookOpen,
  dumbbell: Dumbbell,
  water: Droplets,
  run: Footprints,
  bike: Bike,
  meditate: Brain,
  sleep: BedDouble,
  salad: Salad,
  code: Code2,
  language: Languages,
  music: Music,
  journal: PenLine,
  sun: Sun,
  health: HeartPulse,
  money: PiggyBank,
  screen: Smartphone,
  smoke: CigaretteOff,
  alcohol: WineOff,
  sugar: CandyOff,
  nature: Leaf,
  moon: Moon,
};

const sizeClasses = {
  sm: 'size-9 rounded-xl',
  md: 'size-11 rounded-2xl',
  lg: 'size-14 rounded-2xl',
} as const;

const glyphSizeClasses = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
} as const;

export type HabitIconSize = keyof typeof sizeClasses;

export interface HabitIconProps {
  icon: HabitIconId;
  tone: HabitToneId;
  size?: HabitIconSize;
  className?: string;
}

/** Icono decorativo del hábito con el tinte de su color, adaptado al tema. */
export function HabitIcon({ icon, tone, size = 'md', className }: HabitIconProps) {
  const Icon = HABIT_ICON_COMPONENTS[icon] ?? Target;
  const palette = getHabitTone(tone);
  return (
    <span
      aria-hidden="true"
      className={cn(
        'hf-habit-icon inline-flex shrink-0 items-center justify-center',
        sizeClasses[size],
        className,
      )}
      style={{ '--hf-habit-color': palette.hex } as CSSProperties}
    >
      <Icon className={glyphSizeClasses[size]} strokeWidth={2.1} />
    </span>
  );
}
