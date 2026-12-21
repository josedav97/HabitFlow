import {
  Archive,
  CalendarDays,
  CheckCircle2,
  Circle,
  Pencil,
  ShieldCheck,
  Target,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import {
  getFrequencyLabel,
  getKindLabel,
  formatTargetQuantity,
  type HabitTodayStatus,
} from '../habitFormat';
import type { Habit } from '../types';
import { HabitIcon } from './HabitIcon';

export interface HabitManageCardProps {
  habit: Habit;
  todayStatus: HabitTodayStatus;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}

const TODAY_STATUS_LABELS: Record<HabitTodayStatus, { label: string; icon: typeof Circle }> = {
  done: { label: 'Hecho hoy', icon: CheckCircle2 },
  relapse: { label: 'Recaída registrada hoy', icon: TriangleAlert },
  pending: { label: 'Pendiente hoy', icon: Circle },
  off: { label: 'No programado para hoy', icon: CalendarDays },
};

/** Tarjeta de gestión de un hábito activo: programación, estado de hoy y acciones. */
export function HabitManageCard({
  habit,
  todayStatus,
  onEdit,
  onArchive,
  onDelete,
}: HabitManageCardProps) {
  const statusInfo = TODAY_STATUS_LABELS[todayStatus];
  const StatusIcon = statusInfo.icon;
  const statusLabel =
    todayStatus === 'done' && habit.kind === 'quit'
      ? 'Día limpio hoy'
      : todayStatus === 'pending' && habit.kind === 'quit'
        ? 'Sin registrar hoy'
        : statusInfo.label;

  const statusTone =
    todayStatus === 'done'
      ? 'text-success-strong'
      : todayStatus === 'relapse'
        ? 'text-danger-strong'
        : 'text-ink-muted';

  return (
    <article className="flex h-full flex-col rounded-[24px] border border-line bg-surface p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card-hover">
      <div className="flex items-start gap-3.5">
        <HabitIcon icon={habit.icon} tone={habit.tone} size="md" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold tracking-tight text-ink" title={habit.name}>
            {habit.name}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">{getKindLabel(habit.kind)}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-ink-soft ring-1 ring-line">
          <CalendarDays aria-hidden="true" className="size-3.5 text-ink-faint" />
          {getFrequencyLabel(habit.frequency)}
        </span>
        {habit.kind === 'build' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-ink-soft ring-1 ring-line">
            <Target aria-hidden="true" className="size-3.5 text-ink-faint" />
            {formatTargetQuantity(habit.target ?? { quantity: 1, unit: 'vez' })}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent-strong ring-1 ring-accent-line">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            Sin recaídas
          </span>
        )}
      </div>

      <p className={cn('mt-3 flex items-center gap-1.5 text-xs font-medium', statusTone)}>
        <StatusIcon aria-hidden="true" className="size-3.5 shrink-0" />
        {statusLabel}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-line-subtle pt-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onEdit}
          aria-label={`Editar hábito ${habit.name}`}
          title="Editar hábito"
        >
          <Pencil aria-hidden="true" className="size-4" />
          Editar
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onArchive}
          aria-label={`Archivar hábito ${habit.name}`}
          title="Archivar hábito"
        >
          <Archive aria-hidden="true" className="size-4" />
          Archivar
        </Button>
        <Button
          variant="danger-ghost"
          size="icon-sm"
          className="ml-auto"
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
