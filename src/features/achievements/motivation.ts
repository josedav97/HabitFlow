function dayWord(count: number): string {
  return count === 1 ? 'día' : 'días';
}

/** Mensaje comprensivo que se muestra en la tarjeta tras una recaída. */
export function getRelapseSupportMessage(bestStreak: number): string {
  if (bestStreak >= 2) {
    return `Un tropiezo no borra tu camino: ya sumaste ${bestStreak} días seguidos. Mañana puedes retomarlo con calma.`;
  }
  return 'Un tropiezo no borra tu camino. Mañana puedes retomarlo con calma.';
}

/** Refuerzo positivo para el diálogo de recaída cuando había una racha viva. */
export function getRelapseDialogMessage(streakBefore: number): string | null {
  if (streakBefore <= 0) return null;
  return `Llevas ${streakBefore} ${dayWord(streakBefore)} de racha. Este tropiezo no borra tu camino: mañana puedes retomarlo con calma.`;
}

export interface MotivationInput {
  activeHabits: number;
  currentStreak: number;
  bestStreak: number;
  unlockedBadges: number;
  hasRelapses: boolean;
}

/** Mensaje motivacional contextual para la página de logros. */
export function getMotivationalMessage({
  activeHabits,
  currentStreak,
  bestStreak,
  hasRelapses,
}: MotivationInput): string {
  if (activeHabits === 0) {
    return 'Crea tu primer hábito y empieza con un solo día. Cada gran cambio comienza con un pequeño paso.';
  }
  if (currentStreak >= 30) {
    return `Tu constancia es admirable: llevas ${currentStreak} días seguidos. Sigue cuidando lo que ya es parte de ti.`;
  }
  if (currentStreak >= 7) {
    return `Llevas ${currentStreak} días seguidos. La constancia se está convirtiendo en costumbre: ¡sigue así!`;
  }
  if (currentStreak > 0) {
    return `Cada día cuenta: llevas ${currentStreak} ${dayWord(currentStreak)} seguido${currentStreak === 1 ? '' : 's'}. Sigue construyendo a tu ritmo.`;
  }
  if (bestStreak > 0 && hasRelapses) {
    return `Los tropiezos no borran lo que has construido: tu récord es de ${bestStreak} ${dayWord(bestStreak)}. Hoy es un buen día para volver a empezar.`;
  }
  if (bestStreak > 0) {
    return `Ya demostraste que puedes: tu récord es de ${bestStreak} ${dayWord(bestStreak)}. Marca el día de hoy y retoma el ritmo.`;
  }
  return 'Cada gran cambio empieza con un solo día. Marca el de hoy y mira cómo crece tu racha.';
}
