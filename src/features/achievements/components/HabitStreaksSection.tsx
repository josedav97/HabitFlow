import { Flame, Trophy } from 'lucide-react';
import { HabitIcon } from '@/features/habits/components/HabitIcon';
import { getHabitScheduleSummary } from '@/features/habits/habitFormat';
import type { HabitStreak } from '@/features/habits/habitStreak';
import type { Habit } from '@/features/habits/types';
import { getStreakBadge } from '../achievementCatalog';
import type { Achievement } from '../types';

export interface HabitStreaksSectionProps {
  habits: readonly Habit[];
  streaks: ReadonlyMap<string, HabitStreak>;
  achievements: readonly Achievement[];
}

function dayLabel(count: number): string {
  return count === 1 ? 'día' : 'días';
}

/** Rachas actuales, récords personales e insignias de cada hábito. */
export function HabitStreaksSection({
  habits,
  streaks,
  achievements,
}: HabitStreaksSectionProps) {
  const orderedHabits = [...habits].sort(
    (a, b) => Number(a.status === 'archived') - Number(b.status === 'archived'),
  );

  return (
    <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {orderedHabits.map((habit) => {
        const streak = streaks.get(habit.id) ?? {
          habitId: habit.id,
          current: 0,
          best: 0,
          totalCompleted: 0,
        };
        const earned = achievements
          .filter((achievement) => achievement.habitId === habit.id)
          .sort((a, b) => a.thresholdDays - b.thresholdDays);
        const archived = habit.status === 'archived';

        return (
          <li key={habit.id} className="min-w-0">
            <article className="flex h-full flex-col rounded-[24px] border border-line bg-surface p-4 shadow-card sm:p-5">
              <div className="flex items-start gap-3">
                <HabitIcon icon={habit.icon} tone={habit.tone} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className="min-w-0 truncate text-sm font-bold tracking-tight text-ink"
                      title={habit.name}
                    >
                      {habit.name}
                    </h3>
                    {archived ? (
                      <span className="shrink-0 rounded-full bg-surface-strong px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-muted ring-1 ring-line">
                        Archivado
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {getHabitScheduleSummary(habit)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="min-w-0 rounded-xl bg-surface-muted px-3 py-2 ring-1 ring-line">
                  <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
                    <Flame aria-hidden="true" className="size-3 text-accent" />
                    {archived ? 'Racha al archivar' : 'Racha actual'}
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold tracking-tight text-ink">
                    {streak.current}
                    <span className="ml-1 text-xs font-semibold text-ink-muted">
                      {dayLabel(streak.current)}
                    </span>
                  </p>
                </div>
                <div className="min-w-0 rounded-xl bg-surface-muted px-3 py-2 ring-1 ring-line">
                  <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
                    <Trophy aria-hidden="true" className="size-3 text-success" />
                    Récord personal
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold tracking-tight text-ink">
                    {streak.best}
                    <span className="ml-1 text-xs font-semibold text-ink-muted">
                      {dayLabel(streak.best)}
                    </span>
                  </p>
                </div>
              </div>

              {earned.length > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-ink-faint">Insignias:</span>
                  {earned.map((achievement) => {
                    const badge = getStreakBadge(achievement.thresholdDays);
                    if (!badge) return null;
                    const Icon = badge.icon;
                    return (
                      <span
                        key={achievement.id}
                        title={badge.title}
                        className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent-strong ring-1 ring-accent-line"
                      >
                        <Icon aria-hidden="true" className="size-3" />
                        {achievement.thresholdDays} d
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 text-[11px] text-ink-faint">
                  Aún sin insignias. Cada día cuenta para la primera.
                </p>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
