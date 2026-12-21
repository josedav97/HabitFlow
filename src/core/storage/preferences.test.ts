import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearPreferences,
  DEFAULT_PREFERENCES,
  loadPreferences,
  sanitizePreferences,
  savePreferences,
} from './preferences';

const STORAGE_KEY = 'habiflow.preferences.v1';

describe('preferencias en localStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('devuelve las preferencias por defecto cuando no hay nada guardado', () => {
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
    expect(DEFAULT_PREFERENCES.theme).toBe('system');
  });

  it('guarda y fusiona cambios', () => {
    savePreferences({ activeProfileId: 'perfil-1' });

    expect(loadPreferences().activeProfileId).toBe('perfil-1');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')).toEqual({
      activeProfileId: 'perfil-1',
      theme: 'system',
    });

    savePreferences({ activeProfileId: null });
    expect(loadPreferences().activeProfileId).toBeNull();
  });

  it('guarda el tema sin perder el perfil activo', () => {
    savePreferences({ activeProfileId: 'perfil-1', theme: 'dark' });
    expect(loadPreferences()).toEqual({ activeProfileId: 'perfil-1', theme: 'dark' });

    savePreferences({ theme: 'light' });
    expect(loadPreferences()).toEqual({ activeProfileId: 'perfil-1', theme: 'light' });

    savePreferences({ theme: 'system' });
    expect(loadPreferences()).toEqual({ activeProfileId: 'perfil-1', theme: 'system' });
  });

  it('tolera JSON corrupto sin romper la aplicación', () => {
    window.localStorage.setItem(STORAGE_KEY, '{no-es-json');

    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('sanea valores con tipos o formas incorrectas', () => {
    expect(sanitizePreferences(null)).toEqual({ activeProfileId: null, theme: 'system' });
    expect(sanitizePreferences('texto')).toEqual({ activeProfileId: null, theme: 'system' });
    expect(sanitizePreferences({ activeProfileId: 42, extra: true })).toEqual({
      activeProfileId: null,
      theme: 'system',
    });
    expect(sanitizePreferences({ activeProfileId: '   ' })).toEqual({
      activeProfileId: null,
      theme: 'system',
    });
    expect(sanitizePreferences({ activeProfileId: 'abc' })).toEqual({
      activeProfileId: 'abc',
      theme: 'system',
    });
    expect(sanitizePreferences({ theme: 'neon' }).theme).toBe('system');
    expect(sanitizePreferences({ theme: 42, activeProfileId: 'abc' })).toEqual({
      activeProfileId: 'abc',
      theme: 'system',
    });
    expect(sanitizePreferences({ theme: 'dark' }).theme).toBe('dark');
    expect(sanitizePreferences({ theme: 'light' }).theme).toBe('light');
  });

  it('migra preferencias antiguas sin tema al valor por defecto', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ activeProfileId: 'perfil-1' }));

    expect(loadPreferences()).toEqual({ activeProfileId: 'perfil-1', theme: 'system' });
  });

  it('clearPreferences elimina lo guardado', () => {
    savePreferences({ activeProfileId: 'perfil-1', theme: 'dark' });

    clearPreferences();

    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
