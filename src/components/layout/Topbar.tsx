import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/features/preferences/components/ThemeToggle';
import { ProfileSwitcher } from '@/features/profiles/components/ProfileSwitcher';
import type { AppView } from '@/app/navigation';

export interface TopbarProps {
  title: string;
  onNavigate: (view: AppView) => void;
}

export function Topbar({ title, onNavigate }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <Logo compact className="lg:hidden" />
          <span className="truncate text-[15px] font-bold text-ink lg:text-base">{title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <ProfileSwitcher onManageProfiles={() => onNavigate('profiles')} />
        </div>
      </div>
    </header>
  );
}
