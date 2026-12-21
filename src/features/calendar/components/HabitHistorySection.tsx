import { CheckCircle2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/core/utils/cn';
import { formatShortDateFromKey } from '@/core/utils/date';
import { HabitIcon } from '@/features/habits/components/HabitIcon';
import { getHabitScheduleSummary, getKindLabel } from '@/features/habits/habitFormat';
import type { Habit, HabitEntry } from '@/features/habits/types';
import {
  getHabitHistory,
  getHabitHistoryStats,
  groupHabitHistory,
} from '../calendarFormat';

export interface HabitHistorySectionProps {
  habits: readonly Habit[];
  entries: readonly HabitEntry[];
}

/** Historial individual de un hábito, agrupado por mes. */
export function HabitHistorySection({ habits, entries }: HabitHistorySectionProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = habits.find((habit) => habit.id === selectedId) ?? habits[0] ?? null;

  if (!selected) return null;

  const history = getHabitHistory(entries, selected.id);
  const stats = getHabitHistoryStats(history);
  const groups = groupHabitHistory(history);

  return (
    <section
      aria-labelledby="habit-history-title"
      className="min-w-0 rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="habit-history-title" className="text-lg font-bold tracking-tight text-ink">
            Historial por hábito
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Consulta todos los días registrados de un hábito, incluidos los archivados.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <label
            htmlFor="habit-history-select"
            className="block text-xs font-bold uppercase tracking-wide text-ink-muted"
          >
            Hábito
          </label>
          <select
            id="habit-history-select"
            value={selected.id}
            onChange={(event) => setSelectedId(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink shadow-sm outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/30"
          >
            {habits.map((habit) => (
              <option key={habit.id} value={habit.id}>
                {habit.name}
                {habit.status === 'archived' ? ' (archivado)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-surface-muted p-3 ring-1 ring-line sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <HabitIcon icon={selected.icon} tone={selected.tone} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{selected.name}</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {getKindLabel(selected.kind)} · {getHabitScheduleSummary(selected)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto sm:shrink-0">
          <span className="rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-bold text-success-strong">
            {stats.completed}{' '}
            {selected.kind === 'quit'
              ? stats.completed === 1
                ? 'día limpio'
                : 'días limpios'
              : stats.completed === 1
                ? 'completado'
                : 'completados'}
          </span>
          {selected.kind === 'quit' ? (
            <span className="rounded-full bg-danger-soft px-2.5 py-1 text-[11px] font-bold text-danger-strong">
              {stats.relapses} {stats.relapses === 1 ? 'recaída' : 'recaídas'}
            </span>
          ) : null}
          {selected.status === 'archived' ? (
            <span className="rounded-full bg-surface-strong px-2.5 py-1 text-[11px] font-bold text-ink-muted ring-1 ring-line">
              Archivado
            </span>
          ) : null}
        </div>
      </div>

      {history.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-6 text-center text-sm leading-relaxed text-ink-muted">
          Este hábito aún no tiene registros. Marca tus días desde la página de Hábitos y
          aparecerán aquí.
        </p>
      ) : (
        <div className="mt-4 max-h-[28rem] space-y-5 overflow-y-auto pr-1">
          {groups.map((group) => (
            <div key={group.monthKey}>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
                {group.label}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {group.entries.map((entry) => {
                  const isRelapse = entry.status === 'relapse';
                  const label = isRelapse
                    ? 'Recaída'
                    : selected.kind === 'quit'
                      ? 'Día limpio'
                      : 'Hecho';
                  return (
                    <li
                      key={entry.id}
                      className="rounded-2xl border border-line-subtle bg-surface-muted/50 px-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold tabular-nums text-ink-soft">
                          {formatShortDateFromKey(entry.date)}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
                            isRelapse
                              ? 'bg-danger-soft text-danger-strong'
                              : 'bg-success-soft text-success-strong',
                          )}
                        >
                          {isRelapse ? (
                            <TriangleAlert aria-hidden="true" className="size-3.5" />
                          ) : (
                            <CheckCircle2 aria-hidden="true" className="size-3.5" />
                          )}
                          {label}
                        </span>
                        {!isRelapse && selected.kind === 'build' && entry.count > 0 ? (
                          <span className="text-[11px] font-medium text-ink-muted">
                            {entry.count}{' '}
                            {selected.target?.unit === 'vez'
                              ? entry.count === 1
                                ? 'vez'
                                : 'veces'
                              : (selected.target?.unit ?? '')}
                          </span>
                        ) : null}
                      </div>
                      {isRelapse && entry.note ? (
                        <p className="mt-2 rounded-xl bg-danger-soft px-2.5 py-1.5 text-xs leading-relaxed text-danger-strong">
                          «{entry.note}»
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
