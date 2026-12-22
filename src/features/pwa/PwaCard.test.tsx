import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { resetDatabase } from '@/core/db/database';
import { createProfile } from '@/features/profiles/profileService';
import { resetPwaInstallState } from './pwaInstall';
import { resetServiceWorkerStatus } from './registerServiceWorker';

function createInstallPromptEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  };
  event.prompt = vi.fn(async () => undefined);
  event.userChoice = Promise.resolve({ outcome, platform: 'web' });
  return event;
}

describe('HabitFlow — tarjeta de app instalable (integración)', () => {
  beforeEach(async () => {
    resetPwaInstallState();
    resetServiceWorkerStatus();
    await resetDatabase();
  });

  afterEach(async () => {
    resetPwaInstallState();
    resetServiceWorkerStatus();
    await resetDatabase();
  });

  it('muestra el estado sin conexión y lanza la instalación nativa cuando está disponible', async () => {
    await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    expect(await screen.findByRole('heading', { name: 'App instalable' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'El modo sin conexión se activa en la versión publicada o instalada de la app.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Instalar app' }),
    ).not.toBeInTheDocument();

    const event = createInstallPromptEvent('accepted');
    act(() => {
      window.dispatchEvent(event);
    });

    const installButton = await screen.findByRole('button', { name: 'Instalar app' });
    await user.click(installButton);

    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText('Instalación iniciada. Sigue las indicaciones del navegador.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument(),
    );
  });

  it('muestra las instrucciones manuales cuando el navegador no ofrece el diálogo', async () => {
    await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    expect(
      await screen.findByText(/abre el menú del navegador y elige «Instalar app»/),
    ).toBeInTheDocument();
  });
});
