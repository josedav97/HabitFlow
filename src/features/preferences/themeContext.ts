import { createContext } from 'react';
import type { ThemePreference } from '@/core/storage/preferences';
import type { ResolvedTheme, ThemeOrigin } from './theme';

export interface ThemeContextValue {
  /** Preferencia guardada: 'light' | 'dark' | 'system'. */
  preference: ThemePreference;
  /** Tema realmente aplicado tras resolver 'system'. */
  resolvedTheme: ResolvedTheme;
  /**
   * Cambia y persiste la preferencia de tema. Si se pasa `origin`, la
   * transición circular (cuando está soportada) parte de ese punto.
   */
  setPreference: (preference: ThemePreference, origin?: ThemeOrigin) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);
