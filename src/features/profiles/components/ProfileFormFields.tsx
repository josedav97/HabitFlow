import { Check } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { Input } from '@/components/ui/Input';
import {
  PROFILE_AVATARS,
  PROFILE_COLORS,
  PROFILE_NAME_MAX_LENGTH,
  type ProfileFieldErrors,
  type ProfileInput,
} from '../types';

export type ProfileFormValues = ProfileInput;

export interface ProfileFormFieldsProps {
  idPrefix: string;
  values: ProfileFormValues;
  errors: ProfileFieldErrors;
  disabled?: boolean;
  onChange: (patch: Partial<ProfileFormValues>) => void;
}

/** Campos compartidos por el onboarding y el modal de crear/editar perfil. */
export function ProfileFormFields({
  idPrefix,
  values,
  errors,
  disabled = false,
  onChange,
}: ProfileFormFieldsProps) {
  const nameId = `${idPrefix}-name`;
  const nameErrorId = `${idPrefix}-name-error`;
  const avatarErrorId = `${idPrefix}-avatar-error`;
  const colorErrorId = `${idPrefix}-color-error`;

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label htmlFor={nameId} className="text-sm font-semibold text-ink-soft">
            Nombre del perfil
          </label>
          <span className="text-xs tabular-nums text-ink-faint">
            {values.name.trim().length}/{PROFILE_NAME_MAX_LENGTH}
          </span>
        </div>
        <Input
          id={nameId}
          data-autofocus
          value={values.name}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="Por ejemplo, Ana o Casa"
          maxLength={PROFILE_NAME_MAX_LENGTH}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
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

      <fieldset disabled={disabled}>
        <legend className="mb-2 text-sm font-semibold text-ink-soft">Avatar</legend>
        <div
          role="group"
          aria-label="Elige un avatar"
          className="grid grid-cols-6 gap-2 sm:grid-cols-8"
        >
          {PROFILE_AVATARS.map((emoji) => {
            const selected = values.avatar === emoji;
            return (
              <button
                key={emoji}
                type="button"
                aria-pressed={selected}
                aria-label={`Avatar ${emoji}`}
                onClick={() => onChange({ avatar: emoji })}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-xl text-xl transition-all duration-200 sm:text-[22px]',
                  selected
                    ? 'scale-105 bg-accent-soft shadow-sm shadow-brand-500/20 ring-2 ring-accent'
                    : 'bg-surface-muted ring-1 ring-line hover:scale-105 hover:bg-surface hover:ring-line-strong',
                )}
              >
                <span aria-hidden="true">{emoji}</span>
              </button>
            );
          })}
        </div>
        {errors.avatar ? (
          <p id={avatarErrorId} role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {errors.avatar}
          </p>
        ) : null}
      </fieldset>

      <fieldset disabled={disabled}>
        <legend className="mb-2 text-sm font-semibold text-ink-soft">Color</legend>
        <div role="group" aria-label="Elige un color" className="flex flex-wrap gap-2.5">
          {PROFILE_COLORS.map((color) => {
            const selected = values.color === color.id;
            return (
              <button
                key={color.id}
                type="button"
                aria-pressed={selected}
                aria-label={`Color ${color.label}`}
                title={color.label}
                onClick={() => onChange({ color: color.id })}
                className={cn(
                  'flex size-9 items-center justify-center rounded-full transition-all duration-200 hover:scale-110',
                  selected
                    ? 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface'
                    : 'ring-1 ring-black/10 dark:ring-white/15',
                )}
                style={{ backgroundColor: color.hex }}
              >
                {selected ? (
                  <Check aria-hidden="true" className="size-4 text-white" strokeWidth={3} />
                ) : null}
              </button>
            );
          })}
        </div>
        {errors.color ? (
          <p id={colorErrorId} role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {errors.color}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
