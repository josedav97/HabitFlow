import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/toast/useToast';
import { useProfiles } from '../useProfiles';
import type { Profile } from '../types';

export interface DeleteProfileDialogProps {
  profile: Profile;
  onClose: () => void;
}

export function DeleteProfileDialog({ profile, onClose }: DeleteProfileDialogProps) {
  const { profiles, activeProfile, deleteProfile } = useProfiles();
  const { notify } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isActive = activeProfile?.id === profile.id;
  const isLast = profiles.length <= 1;

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteProfile(profile.id);
      notify(`Perfil «${profile.name}» eliminado.`, { tone: 'info' });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo eliminar el perfil.');
      setDeleting(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title="¿Eliminar este perfil?"
      icon={<Trash2 aria-hidden="true" className="size-5" />}
      confirmLabel="Eliminar perfil"
      loading={deleting}
      error={error}
      onCancel={onClose}
      onConfirm={() => void handleConfirm()}
      description={
        <div className="space-y-2">
          <p>
            Vas a eliminar{' '}
            <strong className="font-semibold text-ink">{profile.name}</strong> y todos sus
            datos asociados: hábitos, registros, recaídas y logros.
          </p>
          <p className="font-medium text-danger">
            Esta acción es permanente y no se puede deshacer.
          </p>
          {isLast ? (
            <p>
              Es tu único perfil, así que volverás a la pantalla de bienvenida para crear uno nuevo.
            </p>
          ) : isActive ? (
            <p>Como es el perfil activo, se activará automáticamente otro de tus perfiles.</p>
          ) : null}
        </div>
      }
    />
  );
}
