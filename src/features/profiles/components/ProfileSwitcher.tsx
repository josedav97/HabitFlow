import { Check, ChevronDown, Settings2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/toast/useToast';
import { cn } from '@/core/utils/cn';
import { useProfiles } from '../useProfiles';
import type { Profile } from '../types';

export interface ProfileSwitcherProps {
  onManageProfiles: () => void;
}

const MENU_ITEM_SELECTOR = '[role="menuitemradio"], [role="menuitem"]';

/** Selector de perfil activo para la barra superior (escritorio y móvil). */
export function ProfileSwitcher({ onManageProfiles }: ProfileSwitcherProps) {
  const { profiles, activeProfile, switchProfile } = useProfiles();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

      const items = Array.from(
        containerRef.current?.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR) ?? [],
      );
      if (items.length === 0) return;

      event.preventDefault();
      const currentIndex = items.indexOf(document.activeElement as HTMLElement);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex =
        currentIndex === -1
          ? event.key === 'ArrowDown'
            ? 0
            : items.length - 1
          : (currentIndex + step + items.length) % items.length;
      items[nextIndex]?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (profile: Profile) => {
    setOpen(false);
    if (profile.id === activeProfile?.id) return;
    switchProfile(profile.id);
    notify(`Ahora estás usando el perfil «${profile.name}».`, { tone: 'info' });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={
          activeProfile
            ? `Perfil activo: ${activeProfile.name}. Cambiar de perfil`
            : 'Cambiar de perfil'
        }
        className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface py-1.5 pl-1.5 pr-2.5 shadow-card transition-all duration-200 hover:border-line-strong hover:shadow-card-hover sm:pr-3.5"
      >
        {activeProfile ? (
          <>
            <Avatar avatar={activeProfile.avatar} color={activeProfile.color} size="sm" />
            <span className="hidden max-w-[150px] truncate text-sm font-bold text-ink sm:block">
              {activeProfile.name}
            </span>
          </>
        ) : (
          <span className="px-2 text-sm font-semibold text-ink-muted">Elegir perfil</span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 text-ink-faint transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Cambiar de perfil"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-line bg-surface p-2 shadow-card-lg animate-menu-in"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-faint">
            Cambiar de perfil
          </p>
          <ul className="max-h-72 space-y-0.5 overflow-y-auto">
            {profiles.map((profile) => {
              const isActive = profile.id === activeProfile?.id;
              return (
                <li key={profile.id}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    onClick={() => handleSelect(profile)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-150',
                      isActive
                        ? 'bg-accent-soft'
                        : 'hover:bg-surface-muted focus-visible:bg-surface-muted',
                    )}
                  >
                    <Avatar avatar={profile.avatar} color={profile.color} size="xs" />
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate text-sm font-semibold',
                        isActive ? 'text-accent-strong' : 'text-ink-soft',
                      )}
                    >
                      {profile.name}
                    </span>
                    {isActive ? (
                      <Check
                        aria-hidden="true"
                        className="size-4 shrink-0 text-accent"
                        strokeWidth={2.5}
                      />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="my-1.5 h-px bg-line-subtle" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onManageProfiles();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-ink-soft transition-colors duration-150 hover:bg-surface-muted hover:text-ink focus-visible:bg-surface-muted"
          >
            <Settings2 aria-hidden="true" className="size-4 text-ink-faint" />
            Gestionar perfiles
          </button>
        </div>
      ) : null}
    </div>
  );
}
