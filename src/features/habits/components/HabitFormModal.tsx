import { AlertCircle, Ban, Check, Minus, Plus, ShieldCheck, Sprout } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast/useToast';
import { cn } from '@/core/utils/cn';
import type { IsoWeekday } from '@/core/utils/date';
import { HabitServiceError } from '../habitService';
import {
  hasHabitErrors,
  normalizeWeekdays,
  validateHabitInput,
} from '../habitValidation';
import { useHabits } from '../useHabits';
import {
  DEFAULT_HABIT_ICON,
  DEFAULT_HABIT_TONE,
  DEFAULT_WEEKDAYS,
  HABIT_ICON_LABELS,
  HABIT_NAME_MAX_LENGTH,
  HABIT_TARGET_MAX,
  HABIT_TONES,
  HABIT_UNIT_MAX_LENGTH,
  HABIT_WEEKLY_DEFAULT,
  HABIT_WEEKLY_MAX,
  HABIT_WEEKLY_MIN,
  WEEKDAYS,
  type Habit,
  type HabitFieldErrors,
  type HabitFrequency,
  type HabitIconId,
  type HabitInput,
  type HabitKind,
  type HabitToneId,
} from '../types';
import { HABIT_ICON_COMPONENTS, HabitIcon } from './HabitIcon';

export interface HabitFormModalProps {
  mode: 'create' | 'edit';
  /** Obligatorio en modo edición. */
  habit?: Habit;
  onClose: () => void;
}

interface HabitFormValues {
  name: string;
  kind: HabitKind;
  icon: HabitIconId;
  tone: HabitToneId;
  frequencyType: HabitFrequency['type'];
  weekdays: IsoWeekday[];
  timesPerWeek: number;
  targetQuantity: string;
  targetUnit: string;
}

const FREQUENCY_OPTIONS: ReadonlyArray<{
  value: HabitFrequency['type'];
  title: string;
  description: string;
}> = [
  { value: 'daily', title: 'Todos los días', description: 'Cada día cuenta.' },
  { value: 'weekdays', title: 'Días concretos', description: 'Elige qué días.' },
  { value: 'weekly', title: 'Veces por semana', description: 'Con flexibilidad.' },
];

function initialValues(habit?: Habit): HabitFormValues {
  if (!habit) {
    return {
      name: '',
      kind: 'build',
      icon: DEFAULT_HABIT_ICON,
      tone: DEFAULT_HABIT_TONE,
      frequencyType: 'daily',
      weekdays: [...DEFAULT_WEEKDAYS],
      timesPerWeek: HABIT_WEEKLY_DEFAULT,
      targetQuantity: '1',
      targetUnit: 'vez',
    };
  }

  return {
    name: habit.name,
    kind: habit.kind,
    icon: habit.icon,
    tone: habit.tone,
    frequencyType: habit.frequency.type,
    weekdays:
      habit.frequency.type === 'weekdays' ? [...habit.frequency.days] : [...DEFAULT_WEEKDAYS],
    timesPerWeek:
      habit.frequency.type === 'weekly' ? habit.frequency.timesPerWeek : HABIT_WEEKLY_DEFAULT,
    targetQuantity: String(habit.target?.quantity ?? 1),
    targetUnit: habit.target?.unit ?? 'vez',
  };
}

function toHabitInput(values: HabitFormValues): HabitInput {
  let frequency: HabitFrequency = { type: 'daily' };
  if (values.kind === 'build') {
    if (values.frequencyType === 'weekdays') {
      frequency = { type: 'weekdays', days: values.weekdays };
    } else if (values.frequencyType === 'weekly') {
      frequency = { type: 'weekly', timesPerWeek: values.timesPerWeek };
    }
  }

  const quantity = Number(values.targetQuantity);
  return {
    name: values.name,
    kind: values.kind,
    icon: values.icon,
    tone: values.tone,
    frequency,
    target:
      values.kind === 'build'
        ? { quantity: Number.isFinite(quantity) ? quantity : 0, unit: values.targetUnit }
        : null,
  };
}

/**
 * Modal para crear o editar un hábito. Se monta solo cuando está abierto; el
 * padre debe usar `key` distinta por hábito para reiniciar el formulario.
 */
export function HabitFormModal({ mode, habit, onClose }: HabitFormModalProps) {
  const { createHabit, updateHabit } = useHabits();
  const { notify } = useToast();
  const formId = useId();
  const idPrefix = useId();
  const isEdit = mode === 'edit' && Boolean(habit);

  const [values, setValues] = useState<HabitFormValues>(() => initialValues(habit));
  const [errors, setErrors] = useState<HabitFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const nameId = `${idPrefix}-name`;
  const nameErrorId = `${idPrefix}-name-error`;
  const quantityId = `${idPrefix}-quantity`;
  const quantityErrorId = `${idPrefix}-quantity-error`;
  const unitId = `${idPrefix}-unit`;
  const unitErrorId = `${idPrefix}-unit-error`;
  const iconErrorId = `${idPrefix}-icon-error`;
  const toneErrorId = `${idPrefix}-tone-error`;
  const frequencyErrorId = `${idPrefix}-frequency-error`;

  const handleChange = (patch: Partial<HabitFormValues>) => {
    setValues((previous) => ({ ...previous, ...patch }));
    setErrors((previous) => (Object.keys(previous).length === 0 ? previous : {}));
    setFormError(null);
  };

  const toggleWeekday = (day: IsoWeekday) => {
    const nextDays = values.weekdays.includes(day)
      ? values.weekdays.filter((item) => item !== day)
      : normalizeWeekdays([...values.weekdays, day]);
    handleChange({ weekdays: nextDays });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = toHabitInput(values);
    const nextErrors = validateHabitInput(input);
    if (hasHabitErrors(nextErrors)) {
      setErrors(nextErrors);
      setFormError(null);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      if (isEdit && habit) {
        const updated = await updateHabit(habit.id, input);
        notify(`Hábito «${updated.name}» actualizado.`);
      } else {
        const created = await createHabit(input);
        notify(`Hábito «${created.name}» creado.`);
      }
      onClose();
    } catch (cause) {
      if (cause instanceof HabitServiceError) {
        setErrors(cause.fieldErrors);
        setFormError(
          cause.code === 'NOT_FOUND' || Object.keys(cause.fieldErrors).length === 0
            ? cause.message
            : null,
        );
      } else {
        setFormError('No se pudo guardar el hábito. Inténtalo de nuevo.');
      }
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) onClose();
  };

  const isBuild = values.kind === 'build';

  return (
    <Modal
      open
      onClose={handleClose}
      title={isEdit ? 'Editar hábito' : 'Nuevo hábito'}
      description={
        isEdit
          ? 'Ajusta el nombre, la frecuencia o el objetivo. Tu historial se conserva.'
          : 'Define qué quieres construir o dejar atrás y con qué frecuencia.'
      }
      size="lg"
      closeOnBackdrop={!submitting}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={submitting}
            loadingLabel={isEdit ? 'Guardando…' : 'Creando…'}
          >
            {isEdit ? 'Guardar cambios' : 'Crear hábito'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor={nameId} className="text-sm font-semibold text-ink-soft">
              Nombre del hábito
            </label>
            <span className="text-xs tabular-nums text-ink-faint">
              {values.name.trim().length}/{HABIT_NAME_MAX_LENGTH}
            </span>
          </div>
          <Input
            id={nameId}
            data-autofocus
            value={values.name}
            onChange={(event) => handleChange({ name: event.target.value })}
            placeholder="Por ejemplo, Leer 20 minutos o Dejar de fumar"
            maxLength={HABIT_NAME_MAX_LENGTH}
            autoComplete="off"
            spellCheck={false}
            disabled={submitting}
            invalid={Boolean(errors.name)}
            aria-invalid={Boolean(errors.name) || undefined}
            aria-describedby={errors.name ? nameErrorId : undefined}
          />
          {errors.name ? (
            <p id={nameErrorId} role="alert" className="mt-1.5 text-sm font-medium text-danger">
              {errors.name}
            </p>
          ) : null}
        </div>

        <fieldset disabled={submitting}>
          <legend className="mb-2 text-sm font-semibold text-ink-soft">Tipo de hábito</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="relative block cursor-pointer">
              <input
                type="radio"
                name={`${idPrefix}-kind`}
                value="build"
                checked={values.kind === 'build'}
                onChange={() => handleChange({ kind: 'build' })}
                className="peer sr-only"
              />
              <span className="flex h-full items-start gap-3 rounded-2xl border border-line bg-surface p-4 transition-all duration-200 hover:border-line-strong peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:ring-2 peer-checked:ring-accent/20 peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                  <Sprout aria-hidden="true" className="size-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">Construir un hábito</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                    Quiero incorporar una rutina nueva.
                  </span>
                </span>
              </span>
            </label>
            <label className="relative block cursor-pointer">
              <input
                type="radio"
                name={`${idPrefix}-kind`}
                value="quit"
                checked={values.kind === 'quit'}
                onChange={() => handleChange({ kind: 'quit' })}
                className="peer sr-only"
              />
              <span className="flex h-full items-start gap-3 rounded-2xl border border-line bg-surface p-4 transition-all duration-200 hover:border-line-strong peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:ring-2 peer-checked:ring-accent/20 peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Ban aria-hidden="true" className="size-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">Dejar un hábito</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                    Quiero abandonar algo que no me suma.
                  </span>
                </span>
              </span>
            </label>
          </div>
          {errors.kind ? (
            <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
              {errors.kind}
            </p>
          ) : null}
        </fieldset>

        {isBuild ? (
          <>
            <fieldset disabled={submitting}>
              <legend className="mb-2 text-sm font-semibold text-ink-soft">Frecuencia</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {FREQUENCY_OPTIONS.map((option) => (
                  <label key={option.value} className="relative block cursor-pointer">
                    <input
                      type="radio"
                      name={`${idPrefix}-frequency`}
                      value={option.value}
                      checked={values.frequencyType === option.value}
                      onChange={() => handleChange({ frequencyType: option.value })}
                      className="peer sr-only"
                    />
                    <span className="flex h-full flex-col rounded-2xl border border-line bg-surface p-3 transition-all duration-200 hover:border-line-strong peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:ring-2 peer-checked:ring-accent/20 peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                      <span className="text-sm font-bold text-ink">{option.title}</span>
                      <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                        {option.description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              {values.frequencyType === 'weekdays' ? (
                <div className="mt-3 rounded-2xl border border-line bg-surface-muted p-4">
                  <p className="text-xs font-semibold text-ink-soft">Elige los días</p>
                  <div
                    role="group"
                    aria-label="Días de la semana"
                    className="mt-2.5 flex flex-wrap gap-2"
                  >
                    {WEEKDAYS.map((day) => {
                      const selected = values.weekdays.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          aria-pressed={selected}
                          aria-label={day.label}
                          title={day.label}
                          onClick={() => toggleWeekday(day.value)}
                          className={cn(
                            'flex size-10 items-center justify-center rounded-xl text-sm font-bold transition-all duration-200 active:scale-95',
                            selected
                              ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                              : 'bg-surface text-ink-muted ring-1 ring-line hover:text-ink hover:ring-line-strong',
                          )}
                        >
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {values.frequencyType === 'weekly' ? (
                <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface-muted px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">Veces por semana</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                      Puedes completarlo cualquier día.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Menos veces por semana"
                      disabled={values.timesPerWeek <= HABIT_WEEKLY_MIN}
                      onClick={() =>
                        handleChange({ timesPerWeek: values.timesPerWeek - 1 })
                      }
                      className="flex size-9 items-center justify-center rounded-xl bg-surface text-ink-soft ring-1 ring-line transition-colors hover:text-ink hover:ring-line-strong disabled:pointer-events-none disabled:opacity-40"
                    >
                      <Minus aria-hidden="true" className="size-4" />
                    </button>
                    <output
                      aria-live="polite"
                      className="min-w-[4.75rem] text-center text-sm font-bold tabular-nums text-ink"
                    >
                      {values.timesPerWeek} {values.timesPerWeek === 1 ? 'vez' : 'veces'}
                    </output>
                    <button
                      type="button"
                      aria-label="Más veces por semana"
                      disabled={values.timesPerWeek >= HABIT_WEEKLY_MAX}
                      onClick={() =>
                        handleChange({ timesPerWeek: values.timesPerWeek + 1 })
                      }
                      className="flex size-9 items-center justify-center rounded-xl bg-surface text-ink-soft ring-1 ring-line transition-colors hover:text-ink hover:ring-line-strong disabled:pointer-events-none disabled:opacity-40"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </div>
              ) : null}

              {errors.frequency ? (
                <p
                  id={frequencyErrorId}
                  role="alert"
                  className="mt-1.5 text-sm font-medium text-danger"
                >
                  {errors.frequency}
                </p>
              ) : null}
            </fieldset>

            <fieldset disabled={submitting}>
              <legend className="text-sm font-semibold text-ink-soft">Objetivo diario</legend>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                ¿Cuánto quieres completar cada día que hagas el hábito?
              </p>
              <div className="mt-2.5 grid grid-cols-[6.5rem_1fr] gap-3">
                <div>
                  <label
                    htmlFor={quantityId}
                    className="mb-1.5 block text-xs font-semibold text-ink-muted"
                  >
                    Cantidad
                  </label>
                  <Input
                    id={quantityId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={HABIT_TARGET_MAX}
                    step={1}
                    value={values.targetQuantity}
                    onChange={(event) => handleChange({ targetQuantity: event.target.value })}
                    disabled={submitting}
                    invalid={Boolean(errors.targetQuantity)}
                    aria-invalid={Boolean(errors.targetQuantity) || undefined}
                    aria-describedby={errors.targetQuantity ? quantityErrorId : undefined}
                  />
                </div>
                <div>
                  <label
                    htmlFor={unitId}
                    className="mb-1.5 block text-xs font-semibold text-ink-muted"
                  >
                    Unidad
                  </label>
                  <Input
                    id={unitId}
                    value={values.targetUnit}
                    onChange={(event) => handleChange({ targetUnit: event.target.value })}
                    placeholder="vasos, minutos, páginas…"
                    maxLength={HABIT_UNIT_MAX_LENGTH}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={submitting}
                    invalid={Boolean(errors.targetUnit)}
                    aria-invalid={Boolean(errors.targetUnit) || undefined}
                    aria-describedby={errors.targetUnit ? unitErrorId : undefined}
                  />
                </div>
              </div>
              {errors.targetQuantity ? (
                <p
                  id={quantityErrorId}
                  role="alert"
                  className="mt-1.5 text-sm font-medium text-danger"
                >
                  {errors.targetQuantity}
                </p>
              ) : null}
              {errors.targetUnit ? (
                <p
                  id={unitErrorId}
                  role="alert"
                  className="mt-1.5 text-sm font-medium text-danger"
                >
                  {errors.targetUnit}
                </p>
              ) : null}
            </fieldset>
          </>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-accent-line bg-accent-soft px-4 py-3.5 text-sm leading-relaxed text-ink-soft">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
            <p>
              Los hábitos a abandonar se registran{' '}
              <strong className="font-semibold text-ink">todos los días</strong>. El objetivo es
              mantenerte sin recaídas: cada día podrás marcar un día limpio o registrar una
              recaída.
            </p>
          </div>
        )}

        <fieldset disabled={submitting}>
          <legend className="mb-2 text-sm font-semibold text-ink-soft">Icono</legend>
          <div
            role="group"
            aria-label="Elige un icono"
            className="grid grid-cols-6 gap-2 min-[480px]:grid-cols-8 sm:grid-cols-11"
          >
            {Object.entries(HABIT_ICON_LABELS).map(([iconId, label]) => {
              const id = iconId as HabitIconId;
              const Icon = HABIT_ICON_COMPONENTS[id];
              const selected = values.icon === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Icono ${label}`}
                  title={label}
                  onClick={() => handleChange({ icon: id })}
                  className={cn(
                    'flex aspect-square items-center justify-center rounded-xl transition-all duration-200',
                    selected
                      ? 'scale-105 bg-accent-soft text-accent-strong shadow-sm ring-2 ring-accent'
                      : 'bg-surface-muted text-ink-muted ring-1 ring-line hover:scale-105 hover:bg-surface hover:text-ink hover:ring-line-strong',
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </button>
              );
            })}
          </div>
          {errors.icon ? (
            <p id={iconErrorId} role="alert" className="mt-1.5 text-sm font-medium text-danger">
              {errors.icon}
            </p>
          ) : null}
        </fieldset>

        <fieldset disabled={submitting}>
          <legend className="mb-2 text-sm font-semibold text-ink-soft">Color</legend>
          <div className="flex flex-wrap items-center gap-2.5">
            <div role="group" aria-label="Elige un color" className="flex flex-wrap gap-2.5">
              {HABIT_TONES.map((tone) => {
                const selected = values.tone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Color ${tone.label}`}
                    title={tone.label}
                    onClick={() => handleChange({ tone: tone.id })}
                    className={cn(
                      'flex size-9 items-center justify-center rounded-full transition-all duration-200 hover:scale-110',
                      selected
                        ? 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface'
                        : 'ring-1 ring-black/10 dark:ring-white/15',
                    )}
                    style={{ backgroundColor: tone.hex }}
                  >
                    {selected ? (
                      <Check aria-hidden="true" className="size-4 text-white" strokeWidth={3} />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <span className="ml-1 hidden items-center gap-2 text-xs text-ink-muted sm:inline-flex">
              <HabitIcon icon={values.icon} tone={values.tone} size="sm" />
              Vista previa
            </span>
          </div>
          {errors.tone ? (
            <p id={toneErrorId} role="alert" className="mt-1.5 text-sm font-medium text-danger">
              {errors.tone}
            </p>
          ) : null}
        </fieldset>

        {formError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger-strong"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{formError}</span>
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
