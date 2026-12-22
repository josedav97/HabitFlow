import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  initPwaInstallCapture,
  promptInstall,
  resetPwaInstallState,
  usePwaInstall,
} from './pwaInstall';

type PromptOutcome = 'accepted' | 'dismissed';

function createInstallPromptEvent(outcome: PromptOutcome = 'accepted') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>;
    userChoice: Promise<{ outcome: PromptOutcome; platform: string }>;
  };
  event.prompt = vi.fn(async () => undefined);
  event.userChoice = Promise.resolve({ outcome, platform: 'web' });
  return event;
}

describe('instalación PWA', () => {
  afterEach(() => {
    resetPwaInstallState();
  });

  it('captura el aviso del navegador y lanza el diálogo nativo', async () => {
    initPwaInstallCapture();
    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.canInstall).toBe(false);

    const event = createInstallPromptEvent('accepted');
    act(() => {
      window.dispatchEvent(event);
    });

    expect(event.defaultPrevented).toBe(true);
    expect(result.current.canInstall).toBe(true);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await promptInstall();
    });

    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    expect(result.current.canInstall).toBe(false);
  });

  it('informa cuando la persona cancela la instalación', async () => {
    initPwaInstallCapture();
    const event = createInstallPromptEvent('dismissed');
    window.dispatchEvent(event);

    await expect(promptInstall()).resolves.toBe('dismissed');
    await expect(promptInstall()).resolves.toBe('unavailable');
  });

  it('marca la app como instalada tras el evento appinstalled', () => {
    initPwaInstallCapture();
    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.isStandalone).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(result.current.isStandalone).toBe(true);
    expect(result.current.canInstall).toBe(false);
  });
});
