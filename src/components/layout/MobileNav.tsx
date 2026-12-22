import { cn } from '@/core/utils/cn';
import { NAV_ITEMS, type AppView } from '@/app/navigation';

export interface MobileNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

export function MobileNav({ currentView, onNavigate }: MobileNavProps) {
  return (
    <nav
      aria-label="Navegación inferior"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.view === currentView;
          return (
            <li key={item.view} className="flex-1">
              <a
                href={item.hash}
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate(item.view);
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold tracking-tight transition-colors duration-200 min-[380px]:text-[11px]',
                  active ? 'text-accent' : 'text-ink-faint hover:text-ink-soft',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-10 items-center justify-center rounded-full transition-all duration-200 min-[380px]:w-11',
                    active && 'bg-accent-soft',
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className="size-[22px]"
                    strokeWidth={active ? 2.4 : 2}
                  />
                </span>
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
