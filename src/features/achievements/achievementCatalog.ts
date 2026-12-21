import {
  Award,
  BadgeCheck,
  Crown,
  Flame,
  Medal,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import type { StreakThreshold } from './types';

export interface StreakBadgeDefinition {
  days: StreakThreshold;
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Catálogo de insignias por racha, de menor a mayor. */
export const STREAK_BADGES: readonly StreakBadgeDefinition[] = [
  {
    days: 3,
    title: 'Primer impulso',
    description: 'Tres días seguidos. El comienzo ya está en marcha.',
    icon: Sparkles,
  },
  {
    days: 7,
    title: 'Una semana',
    description: 'Siete días seguidos. Estás creando un hábito de verdad.',
    icon: Flame,
  },
  {
    days: 14,
    title: 'Quincena',
    description: 'Catorce días seguidos. La constancia empieza a notarse.',
    icon: Star,
  },
  {
    days: 30,
    title: 'Un mes',
    description: 'Treinta días seguidos. Un logro que se sostiene.',
    icon: Medal,
  },
  {
    days: 60,
    title: 'Dos meses',
    description: 'Sesenta días seguidos. Tu rutina ya tiene raíces.',
    icon: Award,
  },
  {
    days: 90,
    title: 'Un trimestre',
    description: 'Noventa días seguidos. Constancia de campeón.',
    icon: BadgeCheck,
  },
  {
    days: 180,
    title: 'Medio año',
    description: 'Ciento ochenta días seguidos. Un cambio profundo.',
    icon: Crown,
  },
  {
    days: 365,
    title: 'Un año entero',
    description: 'Trescientos sesenta y cinco días seguidos. Increíble.',
    icon: Trophy,
  },
];

export function getStreakBadge(days: StreakThreshold): StreakBadgeDefinition | undefined {
  return STREAK_BADGES.find((badge) => badge.days === days);
}
