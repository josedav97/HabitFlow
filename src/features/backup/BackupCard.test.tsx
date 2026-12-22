import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { getAllRecords, resetDatabase } from '@/core/db/database';
import { createHabit } from '@/features/habits/habitService';
import type { HabitInput } from '@/features/habits/types';
import { createProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';
import { exportBackup, serializeBackup } from './backupService';

type User = ReturnType<typeof userEvent.setup>;

const LEER: HabitInput = {
  name: 'Leer',
  kind: 'build',
  icon: 'book',
  tone: 'blue',
  frequency: { type: 'daily' },
  target: { quantity: 20, unit: 'páginas' },
};

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');

function installUrlMocks() {
  const createObjectURL = vi.fn((blob: Blob) => {
    void blob;
    return 'blob:copia';
  });
  const revokeObjectURL = vi.fn((url: string) => {
    void url;
    return undefined;
  });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revokeObjectURL,
  });
  return { createObjectURL, revokeObjectURL };
}

function restoreUrlMocks() {
  if (originalCreateObjectURL) {
    Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
  } else {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: () => 'blob:copia',
    });
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
  } else {
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: () => undefined,
    });
  }
}

async function openProfiles(user: User) {
  await user.click(screen.getAllByRole('link', { name: 'Perfiles' })[0]);
  await screen.findByRole('heading', { name: 'Perfiles', level: 1 });
}

describe('HabitFlow — copias de seguridad (integración)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    restoreUrlMocks();
    await resetDatabase();
  });

  it('exporta todos los datos como archivo JSON descargable', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    await createHabit(ana.id, LEER);
    const { createObjectURL, revokeObjectURL } = installUrlMocks();
    const clickedAnchors: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedAnchors.push(this);
    });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openProfiles(user);

    await user.click(screen.getByRole('button', { name: 'Exportar copia' }));

    expect(
      await screen.findByText('Copia exportada: 1 perfil, 1 hábito y 0 registros.'),
    ).toBeInTheDocument();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(clickedAnchors).toHaveLength(1);
    expect(clickedAnchors[0].download).toMatch(/^habiflow-copia-\d{4}-\d{2}-\d{2}\.json$/);
    expect(revokeObjectURL).toBeDefined();
  });

  it('valida el archivo, pide confirmación e importa la copia sustituyendo los datos', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    await createHabit(ana.id, LEER);
    const backup = await exportBackup();
    await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openProfiles(user);

    const file = new File([serializeBackup(backup)], 'copia.json', {
      type: 'application/json',
    });
    await user.upload(screen.getByLabelText('Archivo de copia de seguridad'), file);

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Importar copia de seguridad',
    });
    expect(within(dialog).getByText(/Se borrarán los datos actuales/)).toBeInTheDocument();
    expect(within(dialog).getByText('Perfiles').closest('div')).toHaveTextContent('1');

    await user.click(within(dialog).getByRole('button', { name: 'Importar y reemplazar' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('alertdialog', { name: 'Importar copia de seguridad' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      await screen.findByText('Copia importada: 1 perfil, 1 hábito y 0 registros.'),
    ).toBeInTheDocument();

    const stored = await getAllRecords<Profile>('profiles');
    expect(stored.map((profile) => profile.name)).toEqual(['Ana']);
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Luis', level: 2 })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('heading', { name: 'Ana', level: 2 })).toBeInTheDocument();
  });

  it('rechaza archivos inválidos sin modificar los datos locales', async () => {
    await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openProfiles(user);

    const file = new File(['{"hola": 1}'], 'invalido.json', { type: 'application/json' });
    await user.upload(screen.getByLabelText('Archivo de copia de seguridad'), file);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se pudo usar el archivo');
    expect(alert).toHaveTextContent('El archivo no es una copia de seguridad de HabitFlow.');
    expect(
      screen.queryByRole('alertdialog', { name: 'Importar copia de seguridad' }),
    ).not.toBeInTheDocument();
    expect(await getAllRecords<Profile>('profiles')).toHaveLength(1);
  });
});
