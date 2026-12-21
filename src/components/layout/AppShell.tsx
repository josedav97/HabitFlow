import { useEffect, type ReactNode } from 'react';
import { MobileNav } from '@/components/layout/MobileNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { labelForView, type AppView } from '@/app/navigation';

export interface AppShellProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  children: ReactNode;
}

export function AppShell({ currentView, onNavigate, children }: AppShellProps) {
  // Al cambiar de vista (o entrar desde el onboarding) volvemos arriba.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [currentView]);

  return (
    <div className="hf-app-ambient min-h-dvh bg-canvas">
      <Sidebar currentView={currentView} onNavigate={onNavigate} />

      <div className="lg:pl-[268px]">
        <Topbar title={labelForView(currentView)} onNavigate={onNavigate} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-14">
          <div key={currentView} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      <MobileNav currentView={currentView} onNavigate={onNavigate} />
    </div>
  );
}
