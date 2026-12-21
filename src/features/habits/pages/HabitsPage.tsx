import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ListChecks,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/toast/useToast';
import { cn } from '@/core/utils/cn';
import { formatLongDateFromKey } from '@/core/utils/date';
import { ArchivedHabitCard } from '../components/ArchivedHabitCard';
import { DeleteHabitDialog } from '../components/DeleteHabitDialog';
import { HabitFormModal } from '../components/HabitFormModal';
import { HabitManageCard } from '../components/HabitManageCard';
import { RelapseDialog } from '../components/RelapseDialog';
import { TodayHabitCard } from '../components/TodayHabitCard';
import {
  getScheduledHabits,
  getTodayStatus,
  getWeeklyProgress,
} from '../habitFormat';
import { useHabits } from '../useHabits';
import { useToday } from '../useToday';
import type { Habit } from '../types';

type FormState = { mode: 'create' } | { mode: 'edit'; habit: Habit };

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function HabitsPage() {
  const {
    activeHabits,
    archivedHabits,
    entries,
    status,
    error,
    archiveHabit,
    restoreHabit,
    toggleCompletion,
    undoRelapse,
    reload,
  } = useHabits();
  const { notify } = useToast();
  const today = useToday();

  const [formState, setFormState] = useState<FormState | null>(null);
  const [relapseHabitId, setRelapseHabitId] = useState<string | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<Habit | null>(null);

  const scheduledHabits = getScheduledHabits(activeHabits, today);
  const todayEntries = new Map(
    entries.filter((entry) => entry.date === today).map((entry) => [entry.habitId, entry]),
  );
  const doneCount = scheduledHabits.filter(
    (habit) => todayEntries.get(habit.id)?.status === 'completed',
  ).length;
  const allDone = scheduledHabits.length > 0 && doneCount === scheduledHabits.length;
  const progressPercent =
    scheduledHabits.length > 0 ? Math.round((doneCount / scheduledHabits.length) * 100) : 0;

  const relapseHabit = relapseHabitId
    ? (activeHabits.find((habit) => habit.id === relapseHabitId) ?? null)
    : null;

  const handleToggle = async (habit: Habit) => {
    try {
      const result = await toggleCompletion(habit.id, today);
      if (result.completed && habit.kind === 'build' && habit.frequency.type === 'weekly') {
        const progress = getWeeklyProgress(habit, entries, today);
        if (progress && !progress.met && progress.completed + 1 === progress.target) {
          notify(`¡Meta semanal de «${habit.name}» completada!`);
        }
      }
    } catch (cause) {
      notify(toErrorMessage(cause, 'No se pudo guardar el registro.'), { tone: 'error' });
    }
  };

  const handleUndoRelapse = async (habit: Habit) => {
    try {
      await undoRelapse(habit.id, today);
    } catch (cause) {
      notify(toErrorMessage(cause, 'No se pudo deshacer la recaída.'), { tone: 'error' });
    }
  };

  const handleArchive = async (habit: Habit) => {
    try {
      await archiveHabit(habit.id);
      notify(`Hábito «${habit.name}» archivado. Puedes restaurarlo cuando quieras.`);
    } catch (cause) {
      notify(toErrorMessage(cause, 'No se pudo archivar el hábito.'), { tone: 'error' });
    }
  };

  const handleRestore = async (habit: Habit) => {
    try {
      await restoreHabit(habit.id);
      notify(`Hábito «${habit.name}» reactivado.`);
    } catch (cause) {
      notify(toErrorMessage(cause, 'No se pudo reactivar el hábito.'), { tone: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Hábitos</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Construye rutinas que duran y deja atrás las que ya no te suman. Marca tu día a día
            y registra cómo avanzas.
          </p>
        </div>
        <Button
          onClick={() => setFormState({ mode: 'create' })}
          disabled={status !== 'ready'}
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Nuevo hábito
        </Button>
      </header>

      {status === 'error' ? (
        <div
          role="alert"
          className="flex flex-col items-center rounded-[28px] border border-danger/30 bg-danger-soft px-6 py-12 text-center"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-surface text-danger shadow-card">
            <AlertTriangle aria-hidden="true" className="size-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold tracking-tight text-ink">
            No pudimos cargar tus hábitos
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            {error ?? 'Ha ocurrido un error inesperado al leer tus datos.'}
          </p>
          <Button className="mt-5" onClick={reload}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Reintentar
          </Button>
        </div>
      ) : status === 'loading' ? (
        <div aria-busy="true" aria-label="Cargando hábitos" className="space-y-4">
          <div className="h-44 animate-pulse rounded-[28px] border border-line bg-surface" />
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="h-48 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-48 animate-pulse rounded-[24px] border border-line bg-surface" />
          </div>
        </div>
      ) : activeHabits.length === 0 && archivedHabits.length === 0 ? (
        <section className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 text-center shadow-card sm:px-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-24 size-64 rounded-full bg-brand-300/20 blur-3xl dark:bg-brand-600/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 size-64 rounded-full bg-fuchsia-300/20 blur-3xl dark:bg-fuchsia-600/10"
          />
          <div className="relative">
            <div className="mx-auto flex size-16 items-center justify-center rounded-[1.5rem] bg-accent-soft text-accent ring-1 ring-accent-line">
              <ListChecks aria-hidden="true" className="size-7" />
            </div>
            <h2 className="mt-5 text-xl font-bold tracking-tight text-ink">
              Aún no tienes hábitos
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              Empieza con un hábito positivo o con uno que quieras dejar. Marca tu día a día y
              observa cómo crece tu constancia.
            </p>
            <Button className="mt-6" onClick={() => setFormState({ mode: 'create' })}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Crear mi primer hábito
            </Button>
            <p className="mt-4 text-xs text-ink-faint">
              Todo se guarda solo en este dispositivo.
            </p>
          </div>
        </section>
      ) : (
        <>
          <section
            aria-labelledby="today-title"
            className="rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-6"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 id="today-title" className="text-lg font-bold tracking-tight text-ink">
                    Hoy
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-muted ring-1 ring-line">
                    <CalendarDays aria-hidden="true" className="size-3.5 text-accent" />
                    {formatLongDateFromKey(today)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Marca lo que vayas completando. Puedes deshacerlo cuando quieras.
                </p>
              </div>

              {scheduledHabits.length > 0 ? (
                <div className="w-full max-w-xs shrink-0 lg:text-right">
                  <p className="text-sm font-bold text-ink">
                    {doneCount} de {scheduledHabits.length} completados hoy
                  </p>
                  {allDone ? (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-success-strong">
                      <CheckCircle2 aria-hidden="true" className="size-3.5" />
                      ¡Todos los hábitos de hoy completados!
                    </p>
                  ) : null}
                  <div
                    role="progressbar"
                    aria-label="Progreso de hoy"
                    aria-valuemin={0}
                    aria-valuemax={scheduledHabits.length}
                    aria-valuenow={doneCount}
                    className="mt-2 h-2 overflow-hidden rounded-full bg-surface-strong"
                  >
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        allDone ? 'bg-success' : 'bg-linear-to-r from-brand-500 to-brand-600',
                      )}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {scheduledHabits.length === 0 ? (
              <div className="mt-5 flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-8 text-center">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-surface text-ink-faint shadow-sm ring-1 ring-line">
                  <CalendarDays aria-hidden="true" className="size-5" />
                </span>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  Hoy no tienes hábitos programados
                </p>
                <p className="max-w-md text-xs leading-relaxed text-ink-muted">
                  Ninguno de tus hábitos activos toca hoy. Disfruta el descanso o ajusta la
                  frecuencia de alguno en «Todos los hábitos».
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {scheduledHabits.map((habit, index) => (
                  <div
                    key={habit.id}
                    className="animate-slide-up"
                    style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
                  >
                    <TodayHabitCard
                      habit={habit}
                      entry={todayEntries.get(habit.id)}
                      entries={entries}
                      dateKey={today}
                      onToggle={() => handleToggle(habit)}
                      onRelapse={() => setRelapseHabitId(habit.id)}
                      onUndoRelapse={() => handleUndoRelapse(habit)}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="all-habits-title" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="all-habits-title"
                  className="text-lg font-bold tracking-tight text-ink"
                >
                  Todos los hábitos
                </h2>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Edita su frecuencia, archívalos o elimínalos.
                </p>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-ink-muted ring-1 ring-line">
                {activeHabits.length} {activeHabits.length === 1 ? 'activo' : 'activos'}
              </span>
            </div>

            {activeHabits.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-line-strong bg-surface/60 px-6 py-8 text-center text-sm text-ink-muted">
                No tienes hábitos activos. Reactiva uno archivado o crea uno nuevo.
              </div>
            ) : (
              <ul className="grid gap-4 lg:grid-cols-2">
                {activeHabits.map((habit, index) => (
                  <li
                    key={habit.id}
                    className="animate-slide-up"
                    style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
                  >
                    <HabitManageCard
                      habit={habit}
                      todayStatus={getTodayStatus(habit, entries, today)}
                      onEdit={() => setFormState({ mode: 'edit', habit })}
                      onArchive={() => void handleArchive(habit)}
                      onDelete={() => setHabitToDelete(habit)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {archivedHabits.length > 0 ? (
            <section aria-labelledby="archived-habits-title" className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2
                    id="archived-habits-title"
                    className="text-lg font-bold tracking-tight text-ink"
                  >
                    Archivados
                  </h2>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-ink-muted ring-1 ring-line">
                    {archivedHabits.length}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  No aparecen en tu día a día, pero conservan su historial.
                </p>
              </div>
              <ul className="grid gap-3 lg:grid-cols-2">
                {archivedHabits.map((habit) => (
                  <li key={habit.id}>
                    <ArchivedHabitCard
                      habit={habit}
                      onRestore={() => void handleRestore(habit)}
                      onDelete={() => setHabitToDelete(habit)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      {formState ? (
        <HabitFormModal
          key={formState.mode === 'edit' ? `edit-${formState.habit.id}` : 'create'}
          mode={formState.mode}
          habit={formState.mode === 'edit' ? formState.habit : undefined}
          onClose={() => setFormState(null)}
        />
      ) : null}

      {relapseHabit ? (
        <RelapseDialog
          key={relapseHabit.id}
          habit={relapseHabit}
          date={today}
          onClose={() => setRelapseHabitId(null)}
        />
      ) : null}

      {habitToDelete ? (
        <DeleteHabitDialog
          key={habitToDelete.id}
          habit={habitToDelete}
          onClose={() => setHabitToDelete(null)}
        />
      ) : null}
    </div>
  );
}
