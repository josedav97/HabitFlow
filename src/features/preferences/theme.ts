import type { ThemePreference } from '@/core/storage/preferences';

export type ResolvedTheme = 'light' | 'dark';

/** Punto de origen (en píxeles de viewport) para la transición circular del tema. */
export interface ThemeOrigin {
  x: number;
  y: number;
}

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#f5f5fa',
  dark: '#0a0a13',
};

const DARK_QUERY = '(prefers-color-scheme: dark)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function canMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

export function getSystemThemeQuery(): MediaQueryList | null {
  return canMatchMedia() ? window.matchMedia(DARK_QUERY) : null;
}

export function getSystemPrefersDark(): boolean {
  return getSystemThemeQuery()?.matches ?? false;
}

export function prefersReducedMotion(): boolean {
  return canMatchMedia() ? window.matchMedia(REDUCED_MOTION_QUERY).matches : false;
}

/** Convierte la preferencia guardada en el tema efectivo ('light' | 'dark'). */
export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

/** Aplica el tema al documento: atributo raíz, color-scheme y theme-color. */
export function applyTheme(theme: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

/**
 * Ejecuta el cambio de tema con una expansión circular desde `origin` si el
 * navegador soporta View Transitions. En cualquier otro caso (o con movimiento
 * reducido) aplica el cambio de inmediato.
 */
export function transitionTheme(update: () => void, origin?: ThemeOrigin): void {
  const doc =
    typeof document !== 'undefined' ? (document as DocumentWithViewTransition) : undefined;

  if (!doc || typeof doc.startViewTransition !== 'function' || !origin || prefersReducedMotion()) {
    update();
    return;
  }

  try {
    const transition = doc.startViewTransition(update);
    transition.ready
      .then(() => {
        const radius = Math.hypot(
          Math.max(origin.x, window.innerWidth - origin.x),
          Math.max(origin.y, window.innerHeight - origin.y),
        );
        doc.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${origin.x}px ${origin.y}px)`,
              `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => undefined);
    transition.finished.catch(() => undefined);
  } catch {
    update();
  }
}
