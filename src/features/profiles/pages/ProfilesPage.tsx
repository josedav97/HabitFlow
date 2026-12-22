import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/toast/useToast';
import { BackupCard } from '@/features/backup/components/BackupCard';
import { DeleteProfileDialog } from '../components/DeleteProfileDialog';
import { ProfileCard } from '../components/ProfileCard';
import { ProfileFormModal } from '../components/ProfileFormModal';
import { useProfiles } from '../useProfiles';
import type { Profile } from '../types';

type FormState = { mode: 'create' } | { mode: 'edit'; profile: Profile };

export function ProfilesPage() {
  const { profiles, activeProfile, switchProfile } = useProfiles();
  const { notify } = useToast();
  const [formState, setFormState] = useState<FormState | null>(null);
  const [profileToDelete, setProfileToDelete] = useState<Profile | null>(null);

  const handleSwitch = (profile: Profile) => {
    switchProfile(profile.id);
    notify(`Ahora estás usando el perfil «${profile.name}».`, { tone: 'info' });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Perfiles
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Cada perfil tiene sus propios hábitos, registros y logros. Cambia entre ellos cuando
            quieras: los datos nunca se mezclan.
          </p>
        </div>
        <Button onClick={() => setFormState({ mode: 'create' })}>
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Nuevo perfil
        </Button>
      </header>

      {profiles.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center">
          <p className="text-sm font-medium text-ink-muted">
            Todavía no hay perfiles. Crea el primero para empezar.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {profiles.map((profile, index) => (
            <li
              key={profile.id}
              className="animate-slide-up"
              style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
            >
              <ProfileCard
                profile={profile}
                isActive={profile.id === activeProfile?.id}
                onSwitch={() => handleSwitch(profile)}
                onEdit={() => setFormState({ mode: 'edit', profile })}
                onDelete={() => setProfileToDelete(profile)}
              />
            </li>
          ))}
        </ul>
      )}

      <BackupCard />

      {formState ? (
        <ProfileFormModal
          key={formState.mode === 'edit' ? `edit-${formState.profile.id}` : 'create'}
          mode={formState.mode}
          profile={formState.mode === 'edit' ? formState.profile : undefined}
          onClose={() => setFormState(null)}
        />
      ) : null}

      {profileToDelete ? (
        <DeleteProfileDialog
          key={profileToDelete.id}
          profile={profileToDelete}
          onClose={() => setProfileToDelete(null)}
        />
      ) : null}
    </div>
  );
}
