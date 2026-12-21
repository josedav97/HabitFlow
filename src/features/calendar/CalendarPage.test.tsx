import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { resetDatabase } from '@/core/db/database';
import { savePreferences } from '@/core/storage/preferences';
import {
  archiveHabit,
  completeHabit,
  createHabit,
  recordRelapse,
} from '@/features/habits/habitService';
import type { Profile } from '@/features/profiles/types';
import { createProfile } from '@/features/profiles/profileService';

type User = ReturnType<typeof userEvent.setup>;

// Lunes 21 de diciembre de 2026 a las 10:00 (hora local).
const TODAY_KEY = '2026-12-21';
const FIXED_NOW = new Date(2026, 11, 21, 10, 0, 0);
const CREATED_AT = new Date(2026, 10, 1, 10, 0, 0);

async function seedProfile(name = 'Ana'): Promise<Profile> {
  const profile = await createProfile({ name, avatar: '🌱', color: 'violet' });
  savePreferences({ activeProfileId: profile.id });
  return profile;
}

async function openCalendar(user: User): Promise<void> {
  await screen.findByRole('heading', { name: 'Hola, Ana' });
  await user.click(screen.getAllByRole('link', { name: 'Calendario' })[0]);
  await screen.findByRole('heading', { name: 'Calendario', level: 1 });
}

describe('HabitFlow — calendario e historial (integración)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await resetDatabase();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await resetDatabase();
  });

  it('muestra el mes con indicadores, el detalle de cada día, la navegación y el historial por hábito', async () => {
    vi.setSystemTime(CREATED_AT);
    const ana = await seedProfile();
    const leer = await createHabit(ana.id, {
      name: 'Leer',
      kind: 'build',
      icon: 'book',
      tone: 'blue',
      frequency: { type: 'daily' },
      target: { quantity: 20, unit: 'páginas' },
    });
    vi.setSystemTime(new Date(2026, 10, 1, 10, 0, 1));
    const fumar = await createHabit(ana.id, {
      name: 'Dejar de fumar',
      kind: 'quit',
      icon: 'smoke',
      tone: 'rose',
      frequency: { type: 'daily' },
      target: null,
    });

    await completeHabit(leer.id, '2026-12-18');
    await completeHabit(leer.id, '2026-12-20');
    await completeHabit(leer.id, TODAY_KEY);
    await completeHabit(fumar.id, TODAY_KEY);
    await recordRelapse(fumar.id, '2026-12-19', 'Cena con amigos');

    vi.setSystemTime(FIXED_NOW);
    const user = userEvent.setup();
    render(<App />);
    await openCalendar(user);

    const monthRegion = await screen.findByRole('region', { name: 'Diciembre 2026' });
    const day21 = within(monthRegion).getByRole('button', {
      name: /Lunes, 21 de diciembre de 2026: 2 de 2 hábitos completados/,
    });
    expect(day21).toHaveAttribute('aria-current', 'date');

    // Detalle del día 21: ambos completados.
    const detail = screen.getByRole('region', { name: 'Detalle del día' });
    expect(within(detail).getByText('Lunes, 21 de diciembre de 2026')).toBeInTheDocument();
    expect(within(detail).getByText('2 de 2 completados')).toBeInTheDocument();
    expect(within(detail).getByText('Leer')).toBeInTheDocument();
    expect(within(detail).getByText('Dejar de fumar')).toBeInTheDocument();
    expect(within(detail).getByText('Hecho')).toBeInTheDocument();
    expect(within(detail).getByText('Día limpio')).toBeInTheDocument();

    // Día 19: recaída con nota y el otro hábito pendiente.
    await user.click(
      within(monthRegion).getByRole('button', {
        name: /Sábado, 19 de diciembre de 2026: 0 de 2 hábitos completados, 1 recaída/,
      }),
    );
    expect(within(detail).getByText('Sábado, 19 de diciembre de 2026')).toBeInTheDocument();
    expect(within(detail).getByText('Recaída')).toBeInTheDocument();
    expect(within(detail).getByText('«Cena con amigos»')).toBeInTheDocument();
    expect(within(detail).getByText('Pendiente')).toBeInTheDocument();

    // Día 18: Leer hecho, Dejar de fumar pendiente.
    await user.click(
      within(monthRegion).getByRole('button', {
        name: /Viernes, 18 de diciembre de 2026: 1 de 2 hábitos completados/,
      }),
    );
    expect(within(detail).getByText('1 de 2 completados')).toBeInTheDocument();
    expect(within(detail).getByText('Hecho')).toBeInTheDocument();
    expect(within(detail).getByText('Pendiente')).toBeInTheDocument();

    // Navegación entre meses y años.
    await user.click(screen.getByRole('button', { name: 'Mes anterior' }));
    expect(
      await screen.findByRole('region', { name: 'Noviembre 2026' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(await screen.findByRole('region', { name: 'Enero 2027' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(await screen.findByRole('region', { name: 'Diciembre 2026' })).toBeInTheDocument();

    // Historial individual: por defecto Leer, con sus tres días completados.
    const history = screen.getByRole('region', { name: 'Historial por hábito' });
    const select = within(history).getByLabelText('Hábito');
    expect(within(history).getByText('3 completados')).toBeInTheDocument();
    expect(within(history).getByText('Diciembre 2026')).toBeInTheDocument();
    expect(within(history).getByText('21 dic 2026')).toBeInTheDocument();
    expect(within(history).getByText('18 dic 2026')).toBeInTheDocument();

    await user.selectOptions(select, fumar.id);
    expect(within(history).getByText('19 dic 2026')).toBeInTheDocument();
    expect(within(history).getByText('«Cena con amigos»')).toBeInTheDocument();
    expect(within(history).getByText('1 día limpio')).toBeInTheDocument();
    expect(within(history).getByText('1 recaída')).toBeInTheDocument();

    // Vista anual tipo contribuciones con navegación de años.
    await user.click(screen.getByRole('button', { name: 'Año' }));
    expect(await screen.findByRole('heading', { name: '2026' })).toBeInTheDocument();
    const yearGroup = screen.getByRole('group', { name: 'Actividad de 2026' });
    const heatDay = within(yearGroup).getByRole('button', {
      name: /Lunes, 21 de diciembre de 2026: 2 de 2 hábitos completados/,
    });
    expect(heatDay).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Año anterior' }));
    expect(await screen.findByRole('heading', { name: '2025' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Año siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Año siguiente' }));
    expect(await screen.findByRole('heading', { name: '2027' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Este año' }));
    expect(await screen.findByRole('heading', { name: '2026' })).toBeInTheDocument();

    // Pulsar un día del mapa anual vuelve al mes correspondiente.
    const heatDayAgain = within(
      screen.getByRole('group', { name: 'Actividad de 2026' }),
    ).getByRole('button', {
      name: /Lunes, 21 de diciembre de 2026: 2 de 2 hábitos completados/,
    });
    await user.click(heatDayAgain);
    expect(await screen.findByRole('region', { name: 'Diciembre 2026' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /Lunes, 21 de diciembre de 2026: 2 de 2 hábitos completados/,
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('invita a crear hábitos cuando todavía no hay datos para el calendario', async () => {
    vi.setSystemTime(FIXED_NOW);
    await seedProfile();
    const user = userEvent.setup();
    render(<App />);
    await openCalendar(user);

    expect(
      await screen.findByRole('heading', { name: 'Tu calendario empieza con un hábito' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ir a mis hábitos' }));
    expect(await screen.findByRole('heading', { name: 'Hábitos', level: 1 })).toBeInTheDocument();
  });

  it('conserva el historial de un hábito archivado sin programarlo después de archivarlo', async () => {
    vi.setSystemTime(CREATED_AT);
    const ana = await seedProfile();
    const meditar = await createHabit(ana.id, {
      name: 'Meditar',
      kind: 'build',
      icon: 'meditate',
      tone: 'violet',
      frequency: { type: 'daily' },
      target: { quantity: 10, unit: 'minutos' },
    });
    await completeHabit(meditar.id, '2026-11-05');

    vi.setSystemTime(new Date(2026, 10, 10, 10, 0, 0));
    await archiveHabit(meditar.id);

    vi.setSystemTime(FIXED_NOW);
    const user = userEvent.setup();
    render(<App />);
    await openCalendar(user);

    // En diciembre el hábito archivado ya no aparece como programado.
    const monthRegion = await screen.findByRole('region', { name: 'Diciembre 2026' });
    await user.click(
      within(monthRegion).getByRole('button', {
        name: /Lunes, 21 de diciembre de 2026: sin hábitos programados/,
      }),
    );
    const detail = screen.getByRole('region', { name: 'Detalle del día' });
    expect(within(detail).getByText('Sin hábitos este día')).toBeInTheDocument();
    expect(within(detail).queryByText('Meditar')).not.toBeInTheDocument();

    // El historial lo incluye, marcado como archivado, con su registro de noviembre.
    const history = screen.getByRole('region', { name: 'Historial por hábito' });
    expect(
      within(history).getByRole('option', { name: 'Meditar (archivado)' }),
    ).toBeInTheDocument();
    expect(within(history).getByText('5 nov 2026')).toBeInTheDocument();
    expect(within(history).getByText('Archivado')).toBeInTheDocument();
    expect(within(history).getByText('1 completado')).toBeInTheDocument();

    // Al volver a noviembre, el día 5 conserva su registro completado.
    await user.click(screen.getByRole('button', { name: 'Mes anterior' }));
    const november = await screen.findByRole('region', { name: 'Noviembre 2026' });
    await user.click(
      within(november).getByRole('button', {
        name: /Jueves, 5 de noviembre de 2026: 1 de 1 hábito completado/,
      }),
    );
    expect(within(detail).getByText('Jueves, 5 de noviembre de 2026')).toBeInTheDocument();
    expect(within(detail).getByText('Meditar')).toBeInTheDocument();
    expect(within(detail).getByText('Hecho')).toBeInTheDocument();
  });
});
