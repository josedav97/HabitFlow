import { AlertCircle, HeartHandshake } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/toast/useToast';
import { getRelapseDialogMessage } from '@/features/achievements/motivation';
import { getHabitStreak } from '../habitStreak';
import { useHabits } from '../useHabits';
import { HABIT_RELAPSE_NOTE_MAX_LENGTH, type Habit } from '../types';

export interface RelapseDialogProps {
  habit: Habit;
  date: string;
  onClose: () => void;
}

/** Diálogo comprensivo para registrar una recaída con una nota opcional. */
export function RelapseDialog({ habit, date, onClose }: RelapseDialogProps) {
  const { recordRelapse, entries } = useHabits();
  const { notify } = useToast();
  const noteId = useId();
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const streakBefore = getHabitStreak(habit, entries, date).current;
  const supportiveMessage = getRelapseDialogMessage(streakBefore);

  const handleClose = () => {
    if (!submitting) onClose();
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await recordRelapse(habit.id, date, note);
      notify('Recaída registrada. Mañana es un nuevo comienzo.', { tone: 'info' });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo registrar la recaída.');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={handleClose}
      title="¿Registrar una recaída?"
      size="sm"
      closeOnBackdrop={!submitting}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={() => void handleConfirm()}
            loading={submitting}
            loadingLabel="Registrando…"
          >
            Registrar recaída
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <HeartHandshake aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-2 text-sm leading-relaxed text-ink-soft">
            <p>
              Registrar una recaída en{' '}
              <strong className="font-semibold text-ink">{habit.name}</strong> no borra tu
              progreso: forma parte del proceso.
            </p>
            <p>
              Hoy no contará como día limpio, pero mañana puedes volver a empezar con calma.
            </p>
            {supportiveMessage ? (
              <p className="rounded-xl bg-accent-soft/70 px-3.5 py-2.5 text-sm font-medium leading-relaxed text-accent-strong">
                {supportiveMessage}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor={noteId} className="text-sm font-semibold text-ink-soft">
              ¿Quieres anotar qué pasó? (opcional)
            </label>
            <span className="text-xs tabular-nums text-ink-faint">
              {note.length}/{HABIT_RELAPSE_NOTE_MAX_LENGTH}
            </span>
          </div>
          <Textarea
            id={noteId}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={HABIT_RELAPSE_NOTE_MAX_LENGTH}
            placeholder="Por ejemplo, una situación difícil o un antojo…"
            disabled={submitting}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger-strong"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
