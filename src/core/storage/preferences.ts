/**
 * Preferencias de la aplicación en localStorage.
 *
 * Solo guardamos ajustes de dispositivo/interfaz; los datos de dominio
 * (perfiles, hábitos, registros, logros) viven en IndexedDB.
 */
const STORAGE_KEY = 'habiflow.preferences.v1';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Preferences {
  /** Id del último perfil activo. `null` si aún no hay ninguno. */
  activeProfileId: string | null;
  /** Tema visual elegido. `system` sigue la preferencia del dispositivo. */
  theme: ThemePreference;
}

export const DEFAULT_PREFERENCES: Readonly<Preferences> = Object.freeze({
  activeProfileId: null,
  theme: 'system',
});

const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];

function sanitizeTheme(raw: unknown): ThemePreference {
  return THEME_PREFERENCES.includes(raw as ThemePreference) ? (raw as ThemePreference) : 'system';
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Normaliza cualquier valor leído para no confiar en datos corruptos o antiguos. */
export function sanitizePreferences(raw: unknown): Preferences {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_PREFERENCES };
  const record = raw as Record<string, unknown>;
  const activeProfileId =
    typeof record.activeProfileId === 'string' && record.activeProfileId.trim().length > 0
      ? record.activeProfileId
      : null;
  return { activeProfileId, theme: sanitizeTheme(record.theme) };
}

export function loadPreferences(): Preferences {
  const storage = getStorage();
  if (!storage) return { ...DEFAULT_PREFERENCES };

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return sanitizePreferences(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(patch: Partial<Preferences>): Preferences {
  const next = sanitizePreferences({ ...loadPreferences(), ...patch });
  const storage = getStorage();
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Almacenamiento lleno o bloqueado: la app sigue funcionando en memoria.
  }
  return next;
}

export function clearPreferences(): void {
  try {
    getStorage()?.removeItem(STORAGE_KEY);
  } catch {
    // Sin acceso a localStorage.
  }
}
