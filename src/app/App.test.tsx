import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getAllByIndex, getAllRecords, putRecord, resetDatabase } from '@/core/db/database';
import { loadPreferences, savePreferences } from '@/core/storage/preferences';
import { createProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';
import { setPrefersDark } from '@/test/matchMedia';
import { App } from './App';

type User = ReturnType<typeof userEvent.setup>;

async function createFirstProfile(user: User, name = 'Ana') {
  const nameInput = await screen.findByLabelText('Nombre del perfil');
  await user.type(nameInput, name);
  await user.click(screen.getByRole('button', { name: 'Crear mi perfil' }));
  await screen.findByRole('heading', { name: `Hola, ${name}` });
}

function cardFor(name: string): HTMLElement {
  const card = screen.getByRole('heading', { name, level: 2 }).closest('article');
  if (!card) throw new Error(`No se encontró la tarjeta del perfil ${name}`);
  return card;
}

describe('HabitFlow — flujos de perfiles (integración)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(async () => {
    await resetDatabase();
  });

  it('muestra el onboarding, valida el formulario y crea el primer perfil persistente', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Crea tu primer perfil' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Crear mi perfil' }));
    expect(await screen.findByText('Escribe un nombre para el perfil.')).toBeInTheDocument();
    expect(await getAllRecords('profiles')).toEqual([]);

    await user.type(screen.getByLabelText('Nombre del perfil'), '  Ana  ');
    await user.click(screen.getByRole('button', { name: 'Avatar 🚀' }));
    await user.click(screen.getByRole('button', { name: 'Color Esmeralda' }));
    await user.click(screen.getByRole('button', { name: 'Crear mi perfil' }));

    expect(await screen.findByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument();
    expect(screen.getAllByText('Perfil activo').length).toBeGreaterThan(0);

    const stored = await getAllRecords<Profile>('profiles');
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      name: 'Ana',
      nameKey: 'ana',
      avatar: '🚀',
      color: 'emerald',
    });
    expect(loadPreferences().activeProfileId).toBe(stored[0].id);
  });

  it('crea un segundo perfil, cambia entre perfiles y restaura el activo al reabrir', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await createFirstProfile(user, 'Ana');

    await user.click(screen.getAllByRole('link', { name: 'Perfiles' })[0]);
    expect(
      await screen.findByRole('heading', { name: 'Perfiles', level: 1 }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nuevo perfil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo perfil' });
    await user.type(within(dialog).getByLabelText('Nombre del perfil'), 'Luis');
    await user.click(within(dialog).getByRole('button', { name: 'Avatar 🦊' }));
    await user.click(within(dialog).getByRole('button', { name: 'Color Azul' }));
    await user.click(within(dialog).getByRole('button', { name: 'Crear perfil' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const anaCard = cardFor('Ana');
    const luisCard = cardFor('Luis');
    expect(within(anaCard).getByText('Perfil activo')).toBeInTheDocument();
    expect(within(luisCard).queryByText('Perfil activo')).not.toBeInTheDocument();

    await user.click(within(luisCard).getByRole('button', { name: 'Usar este perfil' }));
    await waitFor(() =>
      expect(within(luisCard).getByText('Perfil activo')).toBeInTheDocument(),
    );
    expect(within(anaCard).queryByText('Perfil activo')).not.toBeInTheDocument();

    const stored = await getAllRecords<Profile>('profiles');
    const luis = stored.find((profile) => profile.name === 'Luis');
    expect(luis).toMatchObject({ avatar: '🦊', color: 'blue' });
    expect(loadPreferences().activeProfileId).toBe(luis?.id);

    // Simula cerrar y volver a abrir la aplicación en la raíz.
    unmount();
    window.location.hash = '';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hola, Luis' })).toBeInTheDocument();
  });

  it('cambia de perfil desde el selector de la barra superior y navega a gestión', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    savePreferences({ activeProfileId: ana.id });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Ana. Cambiar de perfil' }),
    );
    const menu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    expect(within(menu).getByRole('menuitemradio', { name: 'Ana' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(menu).getByRole('menuitemradio', { name: 'Luis' })).toHaveAttribute(
      'aria-checked',
      'false',
    );

    await user.click(within(menu).getByRole('menuitemradio', { name: 'Luis' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(await screen.findByRole('heading', { name: 'Hola, Luis' })).toBeInTheDocument();
    expect(loadPreferences().activeProfileId).toBe(luis.id);
    expect(await screen.findByText('Ahora estás usando el perfil «Luis».')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Luis. Cambiar de perfil' }),
    );
    const secondMenu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(secondMenu).getByRole('menuitem', { name: 'Gestionar perfiles' }));

    expect(
      await screen.findByRole('heading', { name: 'Perfiles', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('edita el perfil activo desde el dashboard y valida nombres duplicados', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    savePreferences({ activeProfileId: ana.id });

    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar perfil' });
    const nameInput = within(dialog).getByLabelText('Nombre del perfil');
    expect(nameInput).toHaveValue('Ana');

    await user.clear(nameInput);
    await user.type(nameInput, 'Luis');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));
    expect(
      await within(dialog).findByText('Ya existe un perfil con ese nombre.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Editar perfil' })).toBeInTheDocument();

    await user.clear(nameInput);
    await user.type(nameInput, 'Ana María');
    await user.click(within(dialog).getByRole('button', { name: 'Color Rosa' }));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(
      await screen.findByRole('heading', { name: 'Hola, Ana María' }),
    ).toBeInTheDocument();

    const updated = (await getAllRecords<Profile>('profiles')).find(
      (profile) => profile.id === ana.id,
    );
    expect(updated).toMatchObject({
      name: 'Ana María',
      nameKey: 'ana maría',
      color: 'rose',
      createdAt: ana.createdAt,
    });
    expect(loadPreferences().activeProfileId).toBe(ana.id);
  });

  it('elimina perfiles con confirmación, activa otro perfil y vuelve al onboarding al borrar el último', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    savePreferences({ activeProfileId: ana.id });
    await putRecord('habits', { id: 'h-a', profileId: ana.id, name: 'Leer' });
    await putRecord('habits', { id: 'h-b', profileId: luis.id, name: 'Correr' });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await user.click(screen.getAllByRole('link', { name: 'Perfiles' })[0]);
    await screen.findByRole('heading', { name: 'Perfiles', level: 1 });

    // Cancelar no elimina nada.
    await user.click(screen.getByRole('button', { name: 'Eliminar perfil Ana' }));
    let dialog = await screen.findByRole('alertdialog', { name: '¿Eliminar este perfil?' });
    expect(within(dialog).getByText(/se activará automáticamente otro/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(await getAllRecords('profiles')).toHaveLength(2);

    // Confirmar borra el perfil activo, sus datos, y activa a Luis.
    await user.click(screen.getByRole('button', { name: 'Eliminar perfil Ana' }));
    dialog = await screen.findByRole('alertdialog', { name: '¿Eliminar este perfil?' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar perfil' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Ana', level: 2 })).not.toBeInTheDocument(),
    );
    expect(loadPreferences().activeProfileId).toBe(luis.id);
    expect((await getAllRecords<Profile>('profiles')).map((profile) => profile.id)).toEqual([
      luis.id,
    ]);
    expect(await getAllByIndex('habits', 'by-profile', ana.id)).toEqual([]);
    expect(await getAllByIndex('habits', 'by-profile', luis.id)).toHaveLength(1);
    expect(within(cardFor('Luis')).getByText('Perfil activo')).toBeInTheDocument();

    // Borrar el último perfil devuelve al onboarding.
    await user.click(screen.getByRole('button', { name: 'Eliminar perfil Luis' }));
    dialog = await screen.findByRole('alertdialog', { name: '¿Eliminar este perfil?' });
    expect(within(dialog).getByText(/volverás a la pantalla de bienvenida/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar perfil' }));

    expect(
      await screen.findByRole('heading', { name: 'Crea tu primer perfil' }),
    ).toBeInTheDocument();
    expect(await getAllRecords('profiles')).toEqual([]);
    expect(loadPreferences().activeProfileId).toBeNull();

    // Al crear un perfil nuevo desde aquí, siempre se entra por el panel principal.
    await createFirstProfile(user, 'Nuevo');
    expect(window.location.hash).toBe('#/inicio');
  });

  it('cambia el tema desde Apariencia y el botón rápido, lo persiste y lo restaura al reabrir', async () => {
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    savePreferences({ activeProfileId: ana.id });

    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    const group = screen.getByRole('group', { name: 'Tema de la interfaz' });
    expect(within(group).getByRole('radio', { name: 'Sistema' })).toBeChecked();
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'));
    expect(screen.getByText('Siguiendo al sistema · ahora en modo claro')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Oscuro' }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked();
    expect(loadPreferences().theme).toBe('dark');
    expect(screen.getByText('Modo oscuro activado')).toBeInTheDocument();

    // El botón de la barra superior alterna entre claro y oscuro.
    await user.click(screen.getByRole('button', { name: 'Activar modo claro' }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'));
    expect(loadPreferences().theme).toBe('light');
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Activar modo oscuro' }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect(loadPreferences().theme).toBe('dark');

    // Simula reabrir la aplicación: el tema oscuro guardado se restaura.
    unmount();
    document.documentElement.removeAttribute('data-theme');
    window.location.hash = '';
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Activar modo claro' })).toBeInTheDocument();
  });

  it('sigue la preferencia del sistema con el tema Sistema y respeta una elección explícita', async () => {
    setPrefersDark(true);
    const ana = await createProfile({ name: 'Ana', avatar: '🌱', color: 'violet' });
    savePreferences({ activeProfileId: ana.id });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked();
    expect(screen.getByText('Siguiendo al sistema · ahora en modo oscuro')).toBeInTheDocument();

    // El sistema cambia a claro mientras la app sigue abierta.
    act(() => setPrefersDark(false));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'));
    expect(screen.getByText('Siguiendo al sistema · ahora en modo claro')).toBeInTheDocument();

    // Una elección explícita deja de seguir al sistema.
    await user.click(screen.getByRole('radio', { name: 'Claro' }));
    await waitFor(() => expect(loadPreferences().theme).toBe('light'));
    act(() => setPrefersDark(true));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'));
    expect(screen.getByText('Modo claro activado')).toBeInTheDocument();
  });

  it('permite cambiar de tema desde el onboarding antes de crear el primer perfil', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Crea tu primer perfil' });

    await user.click(screen.getByRole('button', { name: 'Activar modo oscuro' }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect(loadPreferences().theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Activar modo claro' })).toBeInTheDocument();
  });
});
