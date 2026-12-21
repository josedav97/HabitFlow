import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { getAllByIndex, getAllRecords, putRecord, resetDatabase } from '@/core/db/database';
import { savePreferences } from '@/core/storage/preferences';
import { createProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';
import type { Habit, HabitEntry } from './types';

type User = ReturnType<typeof userEvent.setup>;

// Lunes 21 de diciembre de 2026 a las 10:00 (hora local).
const TODAY_KEY = '2026-12-21';
const FIXED_NOW = new Date(2026, 11, 21, 10, 0, 0);

async function seedProfile(name = 'Ana'): Promise<Profile> {
  const profile = await createProfile({ name, avatar: '🌱', color: 'violet' });
  savePreferences({ activeProfileId: profile.id });
  return profile;
}

async function openHabits(user: User): Promise<void> {
  await screen.findByRole('heading', { name: 'Hola, Ana' });
  await user.click(screen.getAllByRole('link', { name: 'Hábitos' })[0]);
  await screen.findByRole('heading', { name: 'Hábitos', level: 1 });
}

async function createBuildHabit(
  user: User,
  options: { name: string; quantity?: string; unit?: string } = { name: 'Beber agua' },
): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
  const dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
  await user.type(within(dialog).getByLabelText('Nombre del hábito'), options.name);
  if (options.quantity !== undefined) {
    const quantity = within(dialog).getByLabelText('Cantidad');
    await user.clear(quantity);
    await user.type(quantity, options.quantity);
  }
  if (options.unit !== undefined) {
    const unit = within(dialog).getByLabelText('Unidad');
    await user.clear(unit);
    await user.type(unit, options.unit);
  }
  await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

async function createQuitHabit(user: User, name = 'Dejar de fumar'): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
  const dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
  await user.type(within(dialog).getByLabelText('Nombre del hábito'), name);
  await user.click(within(dialog).getByRole('radio', { name: /Dejar un hábito/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

describe('HabitFlow — gestión de hábitos (integración)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(FIXED_NOW);
    await resetDatabase();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await resetDatabase();
  });

  it('muestra el estado vacío y crea un hábito positivo con frecuencia y objetivo persistentes', async () => {
    const ana = await seedProfile();
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await openHabits(user);

    expect(await screen.findByText('Aún no tienes hábitos')).toBeInTheDocument();
    expect(
      screen.getByText(/Todo se guarda solo en este dispositivo/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Crear mi primer hábito' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });

    // Validación del nombre vacío.
    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    expect(
      await within(dialog).findByText('Escribe un nombre para el hábito.'),
    ).toBeInTheDocument();
    expect(await getAllRecords('habits')).toEqual([]);

    await user.type(within(dialog).getByLabelText('Nombre del hábito'), 'Leer');
    await user.click(within(dialog).getByRole('radio', { name: /Días concretos/ }));
    const daysGroup = within(dialog).getByRole('group', { name: 'Días de la semana' });
    // Por defecto está seleccionado de lunes a viernes: añadimos sábado.
    expect(within(daysGroup).getByRole('button', { name: 'Lunes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(daysGroup).getByRole('button', { name: 'Sábado' }));
    await user.click(within(dialog).getByRole('button', { name: 'Icono Lectura' }));
    await user.click(within(dialog).getByRole('button', { name: 'Color Azul' }));
    const quantity = within(dialog).getByLabelText('Cantidad');
    await user.clear(quantity);
    await user.type(quantity, '20');
    const unit = within(dialog).getByLabelText('Unidad');
    await user.clear(unit);
    await user.type(unit, 'páginas');

    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Aparece en el día de hoy (lunes) y en la lista de gestión.
    expect(
      await screen.findByRole('button', { name: 'Marcar «Leer» como hecho hoy' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Todos los hábitos')).toBeInTheDocument();
    expect(screen.getByText('Lun, mar, mié, jue, vie y sáb')).toBeInTheDocument();
    expect(screen.getByText('20 páginas')).toBeInTheDocument();
    expect(screen.getByText('0 de 1 completados hoy')).toBeInTheDocument();
    expect(screen.getByText('Hábito «Leer» creado.')).toBeInTheDocument();

    const stored = await getAllByIndex<Habit>('habits', 'by-profile', ana.id);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      name: 'Leer',
      kind: 'build',
      icon: 'book',
      tone: 'blue',
      frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5, 6] },
      target: { quantity: 20, unit: 'páginas' },
      status: 'active',
    });

    // Marcar como hecho crea el registro del día y actualiza el progreso.
    await user.click(screen.getByRole('button', { name: 'Marcar «Leer» como hecho hoy' }));
    expect(
      await screen.findByRole('button', { name: 'Desmarcar «Leer» de hoy' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1 de 1 completados hoy')).toBeInTheDocument();
    expect(screen.getByText('¡Todos los hábitos de hoy completados!')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progreso de hoy' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );

    const entries = await getAllByIndex<HabitEntry>('entries', 'by-profile', ana.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      habitId: stored[0].id,
      date: TODAY_KEY,
      status: 'completed',
      count: 20,
    });

    // Desmarcar elimina el registro.
    await user.click(screen.getByRole('button', { name: 'Desmarcar «Leer» de hoy' }));
    expect(
      await screen.findByRole('button', { name: 'Marcar «Leer» como hecho hoy' }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toEqual([]);

    // Reabrir la aplicación conserva el hábito.
    unmount();
    window.location.hash = '';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument();
    expect(await screen.findByText('Leer')).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: 'Hábitos' })[0]);
    expect(
      await screen.findByRole('button', { name: 'Marcar «Leer» como hecho hoy' }),
    ).toBeInTheDocument();
  });

  it('programa un hábito solo en los días elegidos y muestra el progreso semanal', async () => {
    await seedProfile();
    const user = userEvent.setup();
    render(<App />);
    await openHabits(user);

    // Hábito semanal: 3 veces por semana.
    await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
    let dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
    await user.type(within(dialog).getByLabelText('Nombre del hábito'), 'Meditar');
    await user.click(within(dialog).getByRole('radio', { name: /Veces por semana/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Más veces por semana' }));
    expect(within(dialog).getByText('4 veces')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Menos veces por semana' }));
    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await screen.findByText('3 veces por semana')).toBeInTheDocument();
    expect(screen.getByText('0 de 3 esta semana')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Marcar «Meditar» como hecho hoy' }));
    expect(await screen.findByText('1 de 3 esta semana')).toBeInTheDocument();

    // Hábito de martes y jueves: hoy es lunes, así que no toca.
    await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
    dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
    await user.type(within(dialog).getByLabelText('Nombre del hábito'), 'Correr');
    await user.click(within(dialog).getByRole('radio', { name: /Días concretos/ }));
    const daysGroup = within(dialog).getByRole('group', { name: 'Días de la semana' });
    for (const day of ['Lunes', 'Miércoles', 'Viernes']) {
      await user.click(within(daysGroup).getByRole('button', { name: day }));
    }
    await user.click(within(daysGroup).getByRole('button', { name: 'Martes' }));
    await user.click(within(daysGroup).getByRole('button', { name: 'Jueves' }));
    // Sin días seleccionados no se puede guardar.
    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    expect(
      await within(dialog).findByText('Elige al menos un día de la semana.'),
    ).toBeInTheDocument();
    await user.click(within(daysGroup).getByRole('button', { name: 'Martes' }));
    await user.click(within(daysGroup).getByRole('button', { name: 'Jueves' }));
    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // «Correr» no aparece en la sección de hoy, pero sí en la de gestión.
    expect(screen.queryByRole('button', { name: 'Marcar «Correr» como hecho hoy' })).not.toBeInTheDocument();
    expect(screen.getByText('No programado para hoy')).toBeInTheDocument();
    expect(screen.getByText('Mar y jue')).toBeInTheDocument();
    expect(screen.getByText('1 de 1 completados hoy')).toBeInTheDocument();

    // Validación de objetivo: cantidad fuera de rango y unidad vacía.
    await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
    dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
    await user.type(within(dialog).getByLabelText('Nombre del hábito'), 'Estudiar');
    const quantity = within(dialog).getByLabelText('Cantidad');
    await user.clear(quantity);
    await user.type(quantity, '0');
    const unit = within(dialog).getByLabelText('Unidad');
    await user.clear(unit);
    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    expect(
      await within(dialog).findByText('Indica una cantidad entre 1 y 999.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Escribe una unidad (por ejemplo, vasos o minutos).'),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('gestiona días limpios, recaídas con nota y deshacer en hábitos a abandonar', async () => {
    const ana = await seedProfile();
    const user = userEvent.setup();
    render(<App />);
    await openHabits(user);

    await createQuitHabit(user);

    expect(await screen.findByText('Hábito a abandonar')).toBeInTheDocument();
    expect(screen.getByText('Sin recaídas')).toBeInTheDocument();

    // El formulario de un hábito a abandonar no muestra frecuencia ni objetivo.
    await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
    let dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
    await user.click(within(dialog).getByRole('radio', { name: /Dejar un hábito/ }));
    expect(within(dialog).queryByText('Frecuencia')).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Cantidad')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Día limpio.
    await user.click(
      screen.getByRole('button', { name: 'Marcar «Dejar de fumar» como día limpio hoy' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Deshacer día limpio de «Dejar de fumar»' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Día limpio hoy')).toBeInTheDocument();
    expect(screen.getByText('1 de 1 completados hoy')).toBeInTheDocument();

    // Registrar recaída con nota.
    await user.click(screen.getByRole('button', { name: 'Registrar recaída en «Dejar de fumar»' }));
    dialog = await screen.findByRole('dialog', { name: '¿Registrar una recaída?' });
    expect(
      within(dialog).getByText(/no borra tu progreso: forma parte del proceso/),
    ).toBeInTheDocument();
    await user.type(
      within(dialog).getByLabelText('¿Quieres anotar qué pasó? (opcional)'),
      'Cena con amigos',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Registrar recaída' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await screen.findByText('Recaída hoy')).toBeInTheDocument();
    expect(screen.getByText('«Cena con amigos»')).toBeInTheDocument();
    expect(
      screen.getByText('Recaída registrada. Mañana es un nuevo comienzo.'),
    ).toBeInTheDocument();
    expect(screen.getByText('0 de 1 completados hoy')).toBeInTheDocument();

    let entries = await getAllByIndex<HabitEntry>('entries', 'by-profile', ana.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      date: TODAY_KEY,
      status: 'relapse',
      count: 0,
      note: 'Cena con amigos',
    });

    // Deshacer recaída deja el día sin registrar.
    await user.click(
      screen.getByRole('button', { name: 'Deshacer recaída de «Dejar de fumar»' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Marcar «Dejar de fumar» como día limpio hoy' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Recaída hoy')).not.toBeInTheDocument();
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toEqual([]);

    // Cancelar el diálogo de recaída no registra nada.
    await user.click(screen.getByRole('button', { name: 'Registrar recaída en «Dejar de fumar»' }));
    dialog = await screen.findByRole('dialog', { name: '¿Registrar una recaída?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toEqual([]);
    expect(screen.queryByText('Recaída hoy')).not.toBeInTheDocument();
    entries = await getAllByIndex('entries', 'by-profile', ana.id);
    expect(entries).toEqual([]);
  });

  it('valida duplicados, edita, archiva, reactiva y elimina con su historial', async () => {
    const ana = await seedProfile();
    const user = userEvent.setup();
    render(<App />);
    await openHabits(user);

    await createBuildHabit(user, { name: 'Beber agua', quantity: '8', unit: 'vasos' });
    await user.click(screen.getByRole('button', { name: 'Marcar «Beber agua» como hecho hoy' }));
    await screen.findByRole('button', { name: 'Desmarcar «Beber agua» de hoy' });

    // Nombre duplicado (sin distinguir mayúsculas).
    await user.click(screen.getByRole('button', { name: 'Nuevo hábito' }));
    let dialog = await screen.findByRole('dialog', { name: 'Nuevo hábito' });
    await user.type(within(dialog).getByLabelText('Nombre del hábito'), '  BEBER AGUA ');
    await user.click(within(dialog).getByRole('button', { name: 'Crear hábito' }));
    expect(
      await within(dialog).findByText('Ya existe un hábito con ese nombre en este perfil.'),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Editar: cambia nombre, color y objetivo.
    await user.click(screen.getByRole('button', { name: 'Editar hábito Beber agua' }));
    dialog = await screen.findByRole('dialog', { name: 'Editar hábito' });
    const nameInput = within(dialog).getByLabelText('Nombre del hábito');
    expect(nameInput).toHaveValue('Beber agua');
    await user.clear(nameInput);
    await user.type(nameInput, 'Hidratarme');
    await user.click(within(dialog).getByRole('button', { name: 'Color Turquesa' }));
    const quantity = within(dialog).getByLabelText('Cantidad');
    await user.clear(quantity);
    await user.type(quantity, '2');
    const unit = within(dialog).getByLabelText('Unidad');
    await user.clear(unit);
    await user.type(unit, 'litros');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect((await screen.findAllByText('Hidratarme')).length).toBeGreaterThan(0);
    expect(screen.getByText('2 litros')).toBeInTheDocument();
    expect(screen.getByText('Hábito «Hidratarme» actualizado.')).toBeInTheDocument();
    // El historial del día se conserva tras editar.
    expect(
      screen.getByRole('button', { name: 'Desmarcar «Hidratarme» de hoy' }),
    ).toBeInTheDocument();

    const stored = await getAllByIndex<Habit>('habits', 'by-profile', ana.id);
    expect(stored[0]).toMatchObject({
      name: 'Hidratarme',
      nameKey: 'hidratarme',
      tone: 'teal',
      target: { quantity: 2, unit: 'litros' },
    });

    // Archivar: sale de hoy y pasa a la sección de archivados.
    await user.click(screen.getByRole('button', { name: 'Archivar hábito Hidratarme' }));
    expect(await screen.findByText('Archivados')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reactivar hábito Hidratarme' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Desmarcar «Hidratarme» de hoy' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Hoy no tienes hábitos programados')).toBeInTheDocument();
    expect(screen.getByText(/archivado\. Puedes restaurarlo cuando quieras/)).toBeInTheDocument();

    // Reactivar lo devuelve al día de hoy con su registro intacto.
    await user.click(screen.getByRole('button', { name: 'Reactivar hábito Hidratarme' }));
    expect(
      await screen.findByRole('button', { name: 'Desmarcar «Hidratarme» de hoy' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Archivados')).not.toBeInTheDocument();
    expect(screen.getByText('Hábito «Hidratarme» reactivado.')).toBeInTheDocument();

    // Eliminar: confirmación, borrado en cascada del historial y toast.
    await user.click(screen.getByRole('button', { name: 'Eliminar hábito Hidratarme' }));
    dialog = await screen.findByRole('alertdialog', { name: '¿Eliminar este hábito?' });
    expect(within(dialog).getByText(/todo su historial/)).toBeInTheDocument();
    expect(within(dialog).getByText(/no se puede deshacer/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(await getAllByIndex('habits', 'by-profile', ana.id)).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Eliminar hábito Hidratarme' }));
    dialog = await screen.findByRole('alertdialog', { name: '¿Eliminar este hábito?' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar hábito' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());

    expect(await screen.findByText('Aún no tienes hábitos')).toBeInTheDocument();
    expect(screen.getByText('Hábito «Hidratarme» eliminado.')).toBeInTheDocument();
    expect(await getAllByIndex('habits', 'by-profile', ana.id)).toEqual([]);
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toEqual([]);
  });

  it('aísla los hábitos entre perfiles y muestra el resumen del día en el panel', async () => {
    const ana = await seedProfile('Ana');
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });

    const user = userEvent.setup();
    render(<App />);
    await openHabits(user);
    await createBuildHabit(user, { name: 'Beber agua' });

    // El panel muestra el resumen de hoy y enlaza a Hábitos.
    await user.click(screen.getAllByRole('link', { name: 'Inicio' })[0]);
    expect(await screen.findByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Hoy' });
    expect(await within(summary).findByText('Beber agua')).toBeInTheDocument();
    expect(within(summary).getByText('0')).toBeInTheDocument();
    expect(within(summary).getByText(/\/ 1/)).toBeInTheDocument();
    expect(within(summary).getByText('Te queda 1 hábito por hacer.')).toBeInTheDocument();

    await user.click(within(summary).getByRole('button', { name: 'Ver mis hábitos' }));
    expect(await screen.findByRole('heading', { name: 'Hábitos', level: 1 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Marcar «Beber agua» como hecho hoy' }));
    await screen.findByRole('button', { name: 'Desmarcar «Beber agua» de hoy' });

    // Cambiar a Luis: no ve los hábitos de Ana.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Ana. Cambiar de perfil' }),
    );
    const menu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(menu).getByRole('menuitemradio', { name: 'Luis' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(await screen.findByText('Aún no tienes hábitos')).toBeInTheDocument();
    expect(screen.queryByText('Beber agua')).not.toBeInTheDocument();

    // Luis crea su propio hábito con el mismo nombre sin conflicto.
    await createBuildHabit(user, { name: 'Beber agua' });
    expect(
      await screen.findByRole('button', { name: 'Marcar «Beber agua» como hecho hoy' }),
    ).toBeInTheDocument();
    expect(await getAllByIndex('habits', 'by-profile', luis.id)).toHaveLength(1);
    expect(await getAllByIndex('habits', 'by-profile', ana.id)).toHaveLength(1);

    // Al volver a Ana, su hábito sigue completado hoy.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Luis. Cambiar de perfil' }),
    );
    const secondMenu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(secondMenu).getByRole('menuitemradio', { name: 'Ana' }));
    expect(
      await screen.findByRole('button', { name: 'Desmarcar «Beber agua» de hoy' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1 de 1 completados hoy')).toBeInTheDocument();

    // El panel de Ana refleja el día completado.
    await user.click(screen.getAllByRole('link', { name: 'Inicio' })[0]);
    const anaSummary = await screen.findByRole('region', { name: 'Hoy' });
    expect(await within(anaSummary).findByText('¡Día completado!')).toBeInTheDocument();
    expect(within(anaSummary).getByText('Hecho')).toBeInTheDocument();

    // El panel de Luis no tiene registros de Ana.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Ana. Cambiar de perfil' }),
    );
    const thirdMenu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(thirdMenu).getByRole('menuitemradio', { name: 'Luis' }));
    const luisSummary = await screen.findByRole('region', { name: 'Hoy' });
    expect(await within(luisSummary).findByText('Beber agua')).toBeInTheDocument();
    expect(within(luisSummary).getByText('Pendiente')).toBeInTheDocument();
    expect(within(luisSummary).queryByText('Hecho')).not.toBeInTheDocument();
    expect(await getAllByIndex('entries', 'by-profile', luis.id)).toEqual([]);
    expect(await getAllByIndex('entries', 'by-profile', ana.id)).toHaveLength(1);
  });

  it('ignora hábitos heredados malformados sin romper el panel ni la página', async () => {
    const ana = await seedProfile();
    // Registro heredado sin el formato actual: debe ignorarse sin romper la app.
    await putRecord('habits', { id: 'h-legacy', profileId: ana.id, name: 'Leer' });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    expect(await screen.findByText(/Todavía no tienes hábitos activos/)).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Hábitos' })[0]);
    expect(await screen.findByText('Aún no tienes hábitos')).toBeInTheDocument();
    expect(screen.queryByText('Leer')).not.toBeInTheDocument();
  });
});
