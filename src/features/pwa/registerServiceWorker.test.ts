import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  registerServiceWorker,
  resetServiceWorkerStatus,
  useOfflineStatus,
} from './registerServiceWorker';

describe('registro del service worker', () => {
  afterEach(() => {
    resetServiceWorkerStatus();
    vi.unstubAllGlobals();
  });

  it('no registra nada en desarrollo y deja el estado inactivo', async () => {
    const register = vi.fn();
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    await registerServiceWorker({ enabled: false });

    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current).toBe('idle');
    expect(register).not.toHaveBeenCalled();
  });

  it('registra el service worker con el ámbito de la aplicación y queda listo', async () => {
    const register = vi.fn().mockResolvedValue({});
    vi.stubGlobal('navigator', {
      serviceWorker: { register, ready: Promise.resolve({}) },
    });

    await registerServiceWorker({ enabled: true });

    expect(register).toHaveBeenCalledWith(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
    });
    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current).toBe('ready');
  });

  it('marca no compatible cuando el navegador no tiene service worker', async () => {
    vi.stubGlobal('navigator', {});

    await registerServiceWorker({ enabled: true });

    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current).toBe('unsupported');
  });

  it('marca error si falla el registro y permite reintentar', async () => {
    const register = vi
      .fn()
      .mockRejectedValueOnce(new Error('sin permiso'))
      .mockResolvedValueOnce({});
    vi.stubGlobal('navigator', {
      serviceWorker: { register, ready: Promise.resolve({}) },
    });

    await registerServiceWorker({ enabled: true });
    expect(renderHook(() => useOfflineStatus()).result.current).toBe('error');

    await registerServiceWorker({ enabled: true });
    expect(register).toHaveBeenCalledTimes(2);
    expect(renderHook(() => useOfflineStatus()).result.current).toBe('ready');
  });
});
