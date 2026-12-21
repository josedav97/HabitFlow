import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import {
  loadPreferences,
  savePreferences,
  type ThemePreference,
} from '@/core/storage/preferences';
import {
  applyTheme,
  getSystemPrefersDark,
  getSystemThemeQuery,
  resolveTheme,
  transitionTheme,
  type ThemeOrigin,
} from './theme';
import { ThemeContext } from './themeContext';

const PREFERENCES_STORAGE_KEY = 'habiflow.preferences.v1';

/**
 * Mantiene el tema activo sincronizado con <html data-theme>, con el sistema
 * (cuando la preferencia es 'system'), con localStorage y entre pestañas.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(
    () => loadPreferences().theme,
  );
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

  const resolvedTheme = resolveTheme(preference, systemDark);

  // Refleja el tema resuelto en el documento (atributo, color-scheme, theme-color).
  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  // Sigue los cambios del sistema operativo mientras la app está abierta.
  useEffect(() => {
    const media = getSystemThemeQuery();
    if (!media) return;
    const handleChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  // Si otra pestaña cambia el tema, esta se mantiene al día.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== PREFERENCES_STORAGE_KEY) return;
      setPreferenceState(loadPreferences().theme);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setPreference = useCallback((next: ThemePreference, origin?: ThemeOrigin) => {
    savePreferences({ theme: next });

    const nextSystemDark = getSystemPrefersDark();
    const nextResolved = resolveTheme(next, nextSystemDark);

    transitionTheme(() => {
      // flushSync garantiza que el DOM ya tenga el tema nuevo cuando la View
      // Transition captura el estado final.
      flushSync(() => {
        setSystemDark(nextSystemDark);
        setPreferenceState(next);
        applyTheme(nextResolved);
      });
    }, origin);
  }, []);

  const value = useMemo(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
