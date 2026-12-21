import { Settings2, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/core/utils/cn';
import { useProfiles } from '@/features/profiles/useProfiles';
import { NAV_ITEMS, type AppView } from '@/app/navigation';

export interface SidebarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

export function Sidebar({ currentView, onNavigate }: SidebarProps) {
  const { activeProfile } = useProfiles();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] flex-col border-r border-line bg-surface/80 px-5 py-6 backdrop-blur-xl lg:flex">
      <div className="px-2">
        <Logo />
      </div>

      <p className="mt-9 px-3.5 text-[11px] font-bold uppercase tracking-[0.16em] text-ink-faint">
        Espacio
      </p>
      <nav aria-label="Navegación principal" className="mt-2 flex-1">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.view === currentView;
            return (
              <li key={item.view}>
                <a
                  href={item.hash}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate(item.view);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-200',
                    active
                      ? 'bg-accent-soft text-accent-strong shadow-sm shadow-brand-600/5'
                      : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      'size-5 transition-transform duration-200 group-hover:scale-110',
                      active ? 'text-accent' : 'text-ink-faint group-hover:text-ink-soft',
                    )}
                  />
                  {item.label}
                  {active ? (
                    <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-accent" />
                  ) : null}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 space-y-3">
        {activeProfile ? (
          <button
            type="button"
            onClick={() => onNavigate('profiles')}
            aria-label={`Perfil activo: ${activeProfile.name}. Gestionar perfiles`}
            className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface-muted/80 p-3 text-left transition-all duration-200 hover:border-line-strong hover:bg-surface hover:shadow-card"
          >
            <Avatar avatar={activeProfile.avatar} color={activeProfile.color} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-ink">
                {activeProfile.name}
              </span>
              <span className="block text-xs text-ink-muted">Perfil activo</span>
            </span>
            <Settings2 aria-hidden="true" className="size-4 shrink-0 text-ink-faint" />
          </button>
        ) : null}
        <p className="flex items-center gap-2 px-2 text-[11px] leading-relaxed text-ink-faint">
          <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0 text-success" />
          Todo se guarda en este dispositivo.
        </p>
      </div>
    </aside>
  );
}
