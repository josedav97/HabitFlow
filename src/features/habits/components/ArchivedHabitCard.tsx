import { RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatShortDate } from '@/core/utils/date';
import { getFrequencyLabel, getKindLabel } from '../habitFormat';
import type { Habit } from '../types';
import { HabitIcon } from './HabitIcon';

export interface ArchivedHabitCardProps {
  habit: Habit;
  onRestore: () => void;
  onDelete: () => void;
}

/** Tarjeta de un hábito archivado: conserva su historial y puede reactivarse. */
export function ArchivedHabitCard({ habit, onRestore, onDelete }: ArchivedHabitCardProps) {
  return (
    <article className="flex flex-col gap-4 rounded-[24px] border border-dashed border-line-strong bg-surface/60 p-5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <HabitIcon icon={habit.icon} tone={habit.tone} size="md" className="opacity-75" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold tracking-tight text-ink" title={habit.name}>
            {habit.name}
          </h3>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {getKindLabel(habit.kind)} · {getFrequencyLabel(habit.frequency)}
          </p>
          <p className="mt-0.5 text-xs text-ink-faint">
            Archivado el {habit.archivedAt ? formatShortDate(habit.archivedAt) : '—'}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 self-end sm:self-auto">
        <Button
          variant="secondary"
          size="sm"
          onClick={onRestore}
          aria-label={`Reactivar hábito ${habit.name}`}
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Reactivar
        </Button>
        <Button
          variant="danger-ghost"
          size="icon-sm"
          onClick={onDelete}
          aria-label={`Eliminar hábito ${habit.name}`}
          title="Eliminar hábito"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </article>
  );
}
