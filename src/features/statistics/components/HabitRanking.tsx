import { Flame, TrendingDown } from 'lucide-react';
import { HabitIcon } from '@/features/habits/components/HabitIcon';
import type { Habit } from '@/features/habits/types';
import {
  formatRatePercent,
  type HabitPeriodStats,
  type PeriodStatistics,
} from '../statisticsLogic';

export interface HabitRankingProps {
  habits: readonly Habit[];
  ranking: PeriodStatistics['ranking'];
}

interface RankingCardProps {
  id: string;
  title: string;
  description: string;
  icon: typeof Flame;
  tone: 'positive' | 'challenging';
  items: readonly HabitPeriodStats[];
  habitById: Map<string, Habit>;
}

function RankingCard({
  id,
  title,
  description,
  icon: Icon,
  tone,
  items,
  habitById,
}: RankingCardProps) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span
          className={
            tone === 'positive'
              ? 'flex size-11 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success'
              : 'flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent'
          }
        >
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="text-base font-bold tracking-tight text-ink">
            {title}
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{description}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-5 text-center text-sm leading-relaxed text-ink-muted">
          Aún no hay suficientes datos en este periodo.
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {items.map((item, index) => {
            const habit = habitById.get(item.habitId);
            if (!habit) return null;
            const percent = Math.round((item.rate ?? 0) * 100);
            return (
              <li
                key={item.habitId}
                className="flex items-center gap-3 rounded-2xl border border-line-subtle bg-surface-muted/50 p-3"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-extrabold text-ink-muted ring-1 ring-line">
                  {index + 1}
                </span>
                <HabitIcon icon={habit.icon} tone={habit.tone} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className="min-w-0 truncate text-sm font-bold text-ink"
                      title={habit.name}
                    >
                      {habit.name}
                    </p>
                    <span className="shrink-0 text-sm font-extrabold tracking-tight text-ink">
                      {formatRatePercent(item.rate)}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Cumplimiento de ${habit.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-strong"
                  >
                    <div
                      className={
                        tone === 'positive'
                          ? 'h-full rounded-full bg-success'
                          : 'h-full rounded-full bg-accent/70'
                      }
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {item.completed} de {item.expected} completados
                    {item.relapses > 0
                      ? ` · ${item.relapses} ${item.relapses === 1 ? 'recaída' : 'recaídas'}`
                      : ''}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** Dos rankings reales del periodo: mayor constancia y mayor reto. */
export function HabitRanking({ habits, ranking }: HabitRankingProps) {
  const habitById = new Map(habits.map((habit) => [habit.id, habit] as const));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <RankingCard
        id="ranking-consistent-title"
        title="Hábitos más constantes"
        description="Los de mayor porcentaje de cumplimiento en el periodo seleccionado."
        icon={Flame}
        tone="positive"
        items={ranking.mostConsistent}
        habitById={habitById}
      />
      <RankingCard
        id="ranking-difficult-title"
        title="Hábitos más difíciles"
        description="Los que menos porcentaje de cumplimiento tienen en este periodo."
        icon={TrendingDown}
        tone="challenging"
        items={ranking.mostDifficult}
        habitById={habitById}
      />
    </div>
  );
}
