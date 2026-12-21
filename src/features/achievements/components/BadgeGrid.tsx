import { Check, Lock } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { formatShortDate } from '@/core/utils/date';
import type { Habit } from '@/features/habits/types';
import { STREAK_BADGES } from '../achievementCatalog';
import type { Achievement } from '../types';

export interface BadgeGridProps {
  achievements: readonly Achievement[];
  habits: readonly Habit[];
  bestOverall: number;
}

/** Catálogo de insignias por racha con su estado real de desbloqueo. */
export function BadgeGrid({ achievements, habits, bestOverall }: BadgeGridProps) {
  const habitNameById = new Map(habits.map((habit) => [habit.id, habit.name]));
  const achievementsByDays = new Map<number, Achievement[]>();
  for (const achievement of achievements) {
    const list = achievementsByDays.get(achievement.thresholdDays);
    if (list) list.push(achievement);
    else achievementsByDays.set(achievement.thresholdDays, [achievement]);
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {STREAK_BADGES.map((badge) => {
        const Icon = badge.icon;
        const unlocked = achievementsByDays.get(badge.days) ?? [];
        const isUnlocked = unlocked.length > 0;
        const unlockedAt = isUnlocked
          ? unlocked.reduce(
              (earliest, achievement) =>
                achievement.unlockedAt < earliest ? achievement.unlockedAt : earliest,
              unlocked[0].unlockedAt,
            )
          : null;
        const unlockedHabitNames = unlocked
          .map((achievement) => habitNameById.get(achievement.habitId))
          .filter((name): name is string => Boolean(name));
        const progress = Math.min(bestOverall, badge.days);

        return (
          <li
            key={badge.days}
            className={cn(
              'flex min-w-0 flex-col rounded-[24px] border p-4 shadow-card transition-colors',
              isUnlocked
                ? 'border-accent-line bg-surface'
                : 'border-line bg-surface-muted/60',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-2xl',
                  isUnlocked
                    ? 'bg-accent-soft text-accent ring-1 ring-accent-line'
                    : 'bg-surface-strong text-ink-faint',
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1',
                  isUnlocked
                    ? 'bg-success-soft text-success-strong ring-success/20'
                    : 'bg-surface text-ink-faint ring-line',
                )}
              >
                {isUnlocked ? (
                  <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                ) : (
                  <Lock aria-hidden="true" className="size-3" />
                )}
                {isUnlocked ? 'Conseguida' : 'Bloqueada'}
              </span>
            </div>

            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-faint">
              {badge.days} días seguidos
            </p>
            <h3 className="mt-0.5 text-base font-bold tracking-tight text-ink">
              {badge.title}
            </h3>
            <p
              className={cn(
                'mt-1 flex-1 text-xs leading-relaxed',
                isUnlocked ? 'text-ink-muted' : 'text-ink-faint',
              )}
            >
              {badge.description}
            </p>

            <div className="mt-3 border-t border-line-subtle pt-3 text-[11px] leading-relaxed text-ink-muted">
              {isUnlocked && unlockedAt ? (
                <>
                  <p className="font-semibold text-ink-soft">
                    Conseguida el {formatShortDate(unlockedAt)}
                  </p>
                  <p>
                    {unlockedHabitNames.length === 1
                      ? `En «${unlockedHabitNames[0]}»`
                      : `En ${unlocked.length} hábitos`}
                  </p>
                </>
              ) : bestOverall > 0 ? (
                <>
                  <p>
                    Mejor racha: {progress} de {badge.days} días.
                  </p>
                  <div
                    role="progressbar"
                    aria-label={`Progreso de la insignia ${badge.title}`}
                    aria-valuemin={0}
                    aria-valuemax={badge.days}
                    aria-valuenow={progress}
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-strong"
                  >
                    <div
                      className="h-full rounded-full bg-accent/70"
                      style={{ width: `${Math.round((progress / badge.days) * 100)}%` }}
                    />
                  </div>
                </>
              ) : (
                <p>Completa {badge.days} días seguidos para conseguirla.</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
