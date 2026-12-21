import { afterEach, describe, expect, it, vi } from 'vitest';
import { setMediaQuery } from '@/test/matchMedia';
import {
  applyTheme,
  getSystemPrefersDark,
  prefersReducedMotion,
  resolveTheme,
  THEME_COLORS,
  transitionTheme,
} from './theme';

describe('tema de la interfaz', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = '';
    document.querySelector('meta[name="theme-color"]')?.remove();
  });

  it('resuelve la preferencia guardada en un tema efectivo', () => {
    expect(resolveTheme('light', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('system', true)).toBe('dark');
  });

  it('lee las preferencias del sistema y de movimiento reducido', () => {
    expect(getSystemPrefersDark()).toBe(false);
    expect(prefersReducedMotion()).toBe(false);

    setMediaQuery('(prefers-color-scheme: dark)', true);
    setMediaQuery('(prefers-reduced-motion: reduce)', true);

    expect(getSystemPrefersDark()).toBe(true);
    expect(prefersReducedMotion()).toBe(true);
  });

  it('aplica el tema al documento, al color-scheme y al theme-color', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);

    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(meta.getAttribute('content')).toBe(THEME_COLORS.dark);

    applyTheme('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(meta.getAttribute('content')).toBe(THEME_COLORS.light);
  });

  it('aplica el cambio de inmediato si no hay origen o View Transitions', () => {
    const update = vi.fn();
    transitionTheme(update, { x: 10, y: 10 });
    expect(update).toHaveBeenCalledTimes(1);

    const updateWithoutOrigin = vi.fn();
    transitionTheme(updateWithoutOrigin);
    expect(updateWithoutOrigin).toHaveBeenCalledTimes(1);
  });

  it('usa una expansión circular cuando el navegador soporta View Transitions', async () => {
    const animate = vi.fn();
    const originalAnimate = document.documentElement.animate;
    const doc = document as Document & {
      startViewTransition?: typeof document.startViewTransition;
    };
    const originalStart = doc.startViewTransition;

    document.documentElement.animate = animate as unknown as typeof document.documentElement.animate;
    const update = vi.fn();
    const startViewTransition = vi.fn((callback: () => void) => {
      callback();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    doc.startViewTransition = startViewTransition as unknown as typeof document.startViewTransition;

    try {
      transitionTheme(update, { x: 120, y: 80 });
      expect(startViewTransition).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledTimes(1);

      await vi.waitFor(() => expect(animate).toHaveBeenCalledTimes(1));
      const [keyframes, options] = animate.mock.calls[0] as [
        { clipPath: [string, string] },
        { pseudoElement: string },
      ];
      expect(keyframes.clipPath[0]).toBe('circle(0px at 120px 80px)');
      expect(keyframes.clipPath[1]).toMatch(/^circle\(\d+(\.\d+)?px at 120px 80px\)$/);
      expect(options.pseudoElement).toBe('::view-transition-new(root)');
    } finally {
      document.documentElement.animate = originalAnimate;
      doc.startViewTransition = originalStart;
    }
  });

  it('omite la View Transition si se prefiere movimiento reducido', () => {
    const doc = document as Document & {
      startViewTransition?: typeof document.startViewTransition;
    };
    const originalStart = doc.startViewTransition;
    const startViewTransition = vi.fn();
    doc.startViewTransition = startViewTransition as unknown as typeof document.startViewTransition;
    setMediaQuery('(prefers-reduced-motion: reduce)', true);

    try {
      const update = vi.fn();
      transitionTheme(update, { x: 50, y: 50 });
      expect(update).toHaveBeenCalledTimes(1);
      expect(startViewTransition).not.toHaveBeenCalled();
    } finally {
      doc.startViewTransition = originalStart;
    }
  });
});
