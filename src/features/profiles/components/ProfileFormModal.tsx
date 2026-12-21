import { AlertCircle } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast/useToast';
import { ProfileServiceError } from '../profileService';
import { hasErrors, validateProfileInput } from '../profileValidation';
import { useProfiles } from '../useProfiles';
import {
  DEFAULT_PROFILE_AVATAR,
  DEFAULT_PROFILE_COLOR,
  type Profile,
  type ProfileFieldErrors,
} from '../types';
import { ProfileFormFields, type ProfileFormValues } from './ProfileFormFields';

export interface ProfileFormModalProps {
  mode: 'create' | 'edit';
  /** Obligatorio en modo edición. */
  profile?: Profile;
  onClose: () => void;
}

/**
 * Modal para crear o editar un perfil. Se monta solo cuando está abierto; el
 * padre debe usar `key` distinta por perfil para reiniciar el formulario.
 */
export function ProfileFormModal({ mode, profile, onClose }: ProfileFormModalProps) {
  const { profiles, createProfile, updateProfile } = useProfiles();
  const { notify } = useToast();
  const formId = useId();
  const isEdit = mode === 'edit' && Boolean(profile);

  const [values, setValues] = useState<ProfileFormValues>(() =>
    profile
      ? { name: profile.name, avatar: profile.avatar, color: profile.color }
      : { name: '', avatar: DEFAULT_PROFILE_AVATAR, color: DEFAULT_PROFILE_COLOR },
  );
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (patch: Partial<ProfileFormValues>) => {
    setValues((previous) => ({ ...previous, ...patch }));
    setErrors((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(patch) as Array<keyof ProfileFormValues>) {
        delete next[key];
      }
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validateProfileInput(values);
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors);
      setFormError(null);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      if (isEdit && profile) {
        const updated = await updateProfile(profile.id, values);
        notify(`Perfil «${updated.name}» actualizado.`);
      } else {
        const created = await createProfile(values, { activate: profiles.length === 0 });
        notify(`Perfil «${created.name}» creado.`);
      }
      onClose();
    } catch (cause) {
      if (cause instanceof ProfileServiceError) {
        setErrors(cause.fieldErrors);
        setFormError(
          cause.code === 'NOT_FOUND' || Object.keys(cause.fieldErrors).length === 0
            ? cause.message
            : null,
        );
      } else {
        setFormError('No se pudo guardar el perfil. Inténtalo de nuevo.');
      }
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) onClose();
  };

  return (
    <Modal
      open
      onClose={handleClose}
      title={isEdit ? 'Editar perfil' : 'Nuevo perfil'}
      description={
        isEdit
          ? 'Actualiza el nombre, el avatar o el color. Tus datos no cambian.'
          : 'Crea un espacio independiente para otra persona, proyecto o etapa.'
      }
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
            {isEdit ? 'Guardar cambios' : 'Crear perfil'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate>
        <ProfileFormFields
          idPrefix={isEdit && profile ? `edit-${profile.id}` : 'new-profile'}
          values={values}
          errors={errors}
          disabled={submitting}
          onChange={handleChange}
        />
        {formError ? (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger-strong"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{formError}</span>
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
