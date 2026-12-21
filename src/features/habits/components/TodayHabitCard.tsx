import { Check, Flame, HeartHandshake, RotateCcw, ShieldCheck, TriangleAlert, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { getRelapseSupportMessage } from '@/features/achievements/motivation';
import {
  getHabitScheduleSummary,
  getWeeklyProgress,
} from '../habitFormat';
import { getHabitStreak } from '../habitStreak';
import type { Habit, HabitEntry } from '../types';
import { HabitIcon } from './HabitIcon';

export interface TodayHabitCardProps {
  habit: Habit;
  /** Registro de hoy para este hábito, si existe. */
  entry: HabitEntry | undefined;
  entries: readonly HabitEntry[];
  dateKey: string;
  onToggle: () => Promise<void>;
  onRelapse: () => void;
  onUndoRelapse: () => Promise<void>;
}

/** Tarjeta de un hábito programado para hoy, con su registro diario. */
export function TodayHabitCard({
  habit,
  entry,
  entries,
  dateKey,
  onToggle,
  onRelapse,
  onUndoRelapse,
}: TodayHabitCardProps) {
  const [pending, setPending] = useState(false);

  const done = entry?.status === 'completed';
  const relapse = entry?.status === 'relapse';
  const weeklyProgress = getWeeklyProgress(habit, entries, dateKey);
  const streak = getHabitStreak(habit, entries, dateKey);

  const run = async (action: () => Promise<void>) => {
    if (pending) return;
    setPending(true);
    try {
      await action();
    } finally {
      setPending(false);
    }
  };

  return (
    <article
      className={cn(
        'flex flex-col gap-4 rounded-[24px] border p-4 shadow-card transition-all duration-300 sm:flex-row sm:items-center sm:p-5',
        done && 'border-success/35 bg-success-soft/50',
        relapse && 'border-danger/35 bg-danger-soft/50',
        !done && !relapse && 'border-line bg-surface hover:border-line-strong hover:shadow-card-hover',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <HabitIcon icon={habit.icon} tone={habit.tone} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3
              className="min-w-0 truncate text-[15px] font-bold tracking-tight text-ink"
              title={habit.name}
            >
              {habit.name}
            </h3>
            {done && habit.kind === 'build' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success-strong ring-1 ring-success/20">
                <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                Hecho
              </span>
            ) : null}
            {relapse ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-danger-strong ring-1 ring-danger/20">
                <TriangleAlert aria-hidden="true" className="size-3" />
                Recaída hoy
              </span>
            ) : null}
          </div>

          <p className="mt-0.5 truncate text-[13px] text-ink-muted">
            {getHabitScheduleSummary(habit)}
          </p>

          {streak.current > 0 || streak.best > 0 ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {streak.current > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-accent-strong">
                  <Flame aria-hidden="true" className="size-3.5" />
                  Racha de {streak.current} {streak.current === 1 ? 'día' : 'días'}
                </span>
              ) : null}
              {streak.best > 0 ? (
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <Trophy aria-hidden="true" className="size-3.5 text-ink-faint" />
                  Récord: {streak.best} {streak.best === 1 ? 'día' : 'días'}
                </span>
              ) : null}
            </div>
          ) : null}

          {weeklyProgress ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                  weeklyProgress.met
                    ? 'bg-success-soft text-success-strong'
                    : 'bg-accent-soft text-accent-strong',
                )}
              >
                {weeklyProgress.completed} de {weeklyProgress.target} esta semana
              </span>
              <span aria-hidden="true" className="flex items-center gap-1">
                {Array.from({ length: weeklyProgress.target }, (_, index) => (
                  <span
                    key={index}
                    className={cn(
                      'size-1.5 rounded-full transition-colors duration-200',
                      index < weeklyProgress.completed ? 'bg-success' : 'bg-line-strong',
                    )}
                  />
                ))}
              </span>
            </div>
          ) : null}

          {relapse && entry?.note ? (
            <p className="mt-1.5 text-xs italic leading-relaxed text-ink-muted">
              «{entry.note}»
            </p>
          ) : null}

          {relapse ? (
            <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-surface/70 px-2.5 py-2 text-xs leading-relaxed text-ink-soft">
              <HeartHandshake
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-accent"
              />
              <span>{getRelapseSupportMessage(streak.best)}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-auto">
        {habit.kind === 'quit' ? (
          relapse ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => void run(onUndoRelapse)}
              aria-label={`Deshacer recaída de «${habit.name}»`}
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Deshacer recaída
            </Button>
          ) : (
            <>
              <button
                type="button"
                aria-pressed={done}
                disabled={pending}
                aria-label={
                  done
                    ? `Deshacer día limpio de «${habit.name}»`
                    : `Marcar «${habit.name}» como día limpio hoy`
                }
                onClick={() => void run(onToggle)}
                className={cn(
                  'inline-flex h-11 items-center justify-center gap-2 rounded-2xl border-2 px-4 text-sm font-bold transition-all duration-200 active:scale-[0.97] disabled:opacity-60',
                  done
                    ? 'border-success bg-success text-white shadow-lg shadow-success/25'
                    : 'border-line-strong bg-surface text-ink-soft hover:border-success hover:text-success',
                )}
              >
                <ShieldCheck aria-hidden="true" className="size-4" />
                {done ? 'Día limpio' : 'Marcar día limpio'}
              </button>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={onRelapse}
                aria-label={`Registrar recaída en «${habit.name}»`}
                className="text-danger hover:bg-danger-soft hover:text-danger-strong"
              >
                <TriangleAlert aria-hidden="true" className="size-4" />
                Recaída
              </Button>
            </>
          )
        ) : (
          <button
            type="button"
            aria-pressed={done}
            disabled={pending}
            aria-label={
              done
                ? `Desmarcar «${habit.name}» de hoy`
                : `Marcar «${habit.name}» como hecho hoy`
            }
            onClick={() => void run(onToggle)}
            className={cn(
              'flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 transition-all duration-200 active:scale-95 disabled:opacity-60',
              done
                ? 'border-success bg-success text-white shadow-lg shadow-success/25'
                : 'border-line-strong bg-surface text-ink-faint hover:border-success hover:text-success',
            )}
          >
            <Check
              key={done ? 'done' : 'pending'}
              aria-hidden="true"
              className={cn('size-5', done ? 'animate-pop' : 'opacity-70')}
              strokeWidth={3}
            />
          </button>
        )}
      </div>
    </article>
  );
}
