import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/toast/useToast';
import { useHabits } from '../useHabits';
import type { Habit } from '../types';

export interface DeleteHabitDialogProps {
  habit: Habit;
  onClose: () => void;
}

export function DeleteHabitDialog({ habit, onClose }: DeleteHabitDialogProps) {
  const { deleteHabit } = useHabits();
  const { notify } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteHabit(habit.id);
      notify(`Hábito «${habit.name}» eliminado.`, { tone: 'info' });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo eliminar el hábito.');
      setDeleting(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title="¿Eliminar este hábito?"
      icon={<Trash2 aria-hidden="true" className="size-5" />}
      confirmLabel="Eliminar hábito"
      loading={deleting}
      error={error}
      onCancel={onClose}
      onConfirm={() => void handleConfirm()}
      description={
        <div className="space-y-2">
          <p>
            Vas a eliminar{' '}
            <strong className="font-semibold text-ink">{habit.name}</strong> y todo su historial
            de registros{habit.kind === 'quit' ? ', incluidas sus recaídas' : ''}.
          </p>
          <p className="font-medium text-danger">
            Esta acción es permanente y no se puede deshacer.
          </p>
          <p>
            Si solo quieres dejar de verlo en tu día a día, puedes{' '}
            <strong className="font-semibold text-ink">archivarlo</strong> y conservar su
            historial.
          </p>
        </div>
      }
    />
  );
}
