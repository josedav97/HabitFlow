import { ArrowRightLeft, Check, Pencil, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { formatShortDate } from '@/core/utils/date';
import { getProfileColor, type Profile } from '../types';

export interface ProfileCardProps {
  profile: Profile;
  isActive: boolean;
  onSwitch: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ProfileCard({ profile, isActive, onSwitch, onEdit, onDelete }: ProfileCardProps) {
  const palette = getProfileColor(profile.color);

  return (
    <article
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-[28px] border bg-surface p-6 transition-all duration-300',
        isActive
          ? 'border-accent-line shadow-card-hover ring-1 ring-accent-line'
          : 'border-line shadow-card hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card-hover',
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1.5"
        style={{ background: `linear-gradient(90deg, ${palette.hex}, ${palette.hex}55)` }}
      />

      <div className="flex items-start justify-between gap-3">
        <Avatar avatar={profile.avatar} color={profile.color} size="lg" />
        {isActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success-strong ring-1 ring-success/20">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            Perfil activo
          </span>
        ) : null}
      </div>

      <div className="mt-4 flex-1">
        <h2 className="truncate text-lg font-bold tracking-tight text-ink" title={profile.name}>
          {profile.name}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Creado el {formatShortDate(profile.createdAt)}</p>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-line-subtle pt-4">
        {isActive ? (
          <span className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface-muted text-[13px] font-semibold text-ink-muted">
            <Check aria-hidden="true" className="size-4" /> En uso
          </span>
        ) : (
          <Button variant="secondary" size="sm" className="flex-1" onClick={onSwitch}>
            <ArrowRightLeft aria-hidden="true" className="size-4" /> Usar este perfil
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Editar perfil ${profile.name}`}
          title="Editar perfil"
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" className="size-4" />
        </Button>
        <Button
          variant="danger-ghost"
          size="icon-sm"
          aria-label={`Eliminar perfil ${profile.name}`}
          title="Eliminar perfil"
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </article>
  );
}
