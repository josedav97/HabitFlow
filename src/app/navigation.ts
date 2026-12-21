import { Home, ListChecks, Users, type LucideIcon } from 'lucide-react';

export type AppView = 'dashboard' | 'habits' | 'profiles';

export interface NavItem {
  view: AppView;
  label: string;
  hash: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { view: 'dashboard', label: 'Inicio', hash: '#/inicio', icon: Home },
  { view: 'habits', label: 'Hábitos', hash: '#/habitos', icon: ListChecks },
  { view: 'profiles', label: 'Perfiles', hash: '#/perfiles', icon: Users },
];

const DEFAULT_VIEW: AppView = 'dashboard';

export function hashForView(view: AppView): string {
  return NAV_ITEMS.find((item) => item.view === view)?.hash ?? NAV_ITEMS[0].hash;
}

export function viewFromHash(hash: string): AppView {
  return NAV_ITEMS.find((item) => item.hash === hash)?.view ?? DEFAULT_VIEW;
}

export function labelForView(view: AppView): string {
  return NAV_ITEMS.find((item) => item.view === view)?.label ?? '';
}
