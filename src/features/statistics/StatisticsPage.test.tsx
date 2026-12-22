import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { putRecord, resetDatabase } from '@/core/db/database';
import { savePreferences } from '@/core/storage/preferences';
import {
  completeHabit,
  createHabit,
  recordRelapse,
} from '@/features/habits/habitService';
import type { Habit, HabitInput } from '@/features/habits/types';
import { createProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';

type User = ReturnType<typeof userEvent.setup>;

// Jueves 24 de diciembre de 2026 a las 10:00 (hora local).
// Semana actual: del 21 al 27 de diciembre.
const TODAY_KEY = '2026-12-24';
const FIXED_NOW = new Date(2026, 11, 24, 10, 0, 0);

const LEER: HabitInput = {
  name: 'Leer',
  kind: 'build',
  icon: 'book',
  tone: 'blue',
  frequency: { type: 'daily' },
  target: { quantity: 20, unit: 'páginas' },
};

const CORRER: HabitInput = {
  name: 'Correr',
  kind: 'build',
  icon: 'run',
  tone: 'emerald',
  frequency: { type: 'weekdays', days: [1, 3, 5] },
  target: { quantity: 5, unit: 'km' },
};

const FUMAR: HabitInput = {
  name: 'Dejar de fumar',
  kind: 'quit',
  icon: 'smoke',
  tone: 'rose',
  frequency: { type: 'daily' },
  target: null,
};

function isoAt(dateKey: string, hour = 10): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour).toISOString();
}

async function seedProfile(name = 'Ana'): Promise<Profile> {
  const profile = await createProfile({ name, avatar: '🌱', color: 'violet' });
  savePreferences({ activeProfileId: profile.id });
  return profile;
}

async function seedHabit(
  profileId: string,
  input: HabitInput,
  createdKey = '2026-11-01',
): Promise<Habit> {
  const created = await createHabit(profileId, input);
  const timestamp = isoAt(createdKey);
  const habit: Habit = { ...created, createdAt: timestamp, updatedAt: timestamp };
  await putRecord('habits', habit);
  return habit;
}

async function completeDates(habitId: string, dates: readonly string[]): Promise<void> {
  for (const date of dates) {
    await completeHabit(habitId, date);
  }
}

async function openView(
  user: User,
  name: 'Inicio' | 'Hábitos' | 'Estadísticas',
): Promise<void> {
  await user.click(screen.getAllByRole('link', { name })[0]);
}

function statCard(
  summary: HTMLElement,
  name: 'Cumplimiento' | 'Comparación' | 'Actividad',
): HTMLElement {
  const heading = within(summary).getByRole('heading', { name });
  const card = heading.closest('article');
  if (!card) throw new Error(`No se encontró la tarjeta de ${name}`);
  return card;
}

function rankingItems(regionName: string): HTMLElement[] {
  const region = screen.getByRole('region', { name: regionName });
  return within(region).getAllByRole('listitem');
}

function habitStatRow(habitName: string): HTMLElement {
  const section = screen.getByRole('region', { name: 'Cumplimiento por hábito' });
  const heading = within(section).getByRole('heading', { name: habitName, level: 3 });
  const row = heading.closest('li');
  if (!row) throw new Error(`No se encontró la fila de ${habitName}`);
  return row;
}

describe('HabitFlow — estadísticas (integración)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(FIXED_NOW);
    await resetDatabase();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await resetDatabase();
  });

  it('muestra porcentajes, comparaciones, rankings y evolución semanal y mensual', async () => {
    const ana = await seedProfile();
    const leer = await seedHabit(ana.id, LEER, '2026-11-01');
    const correr = await seedHabit(ana.id, CORRER, '2026-11-02');
    const fumar = await seedHabit(ana.id, FUMAR, '2026-11-03');

    // Semana anterior (14 al 20): Leer 5/7, Correr 2/3, Fumar 6/7 con una recaída.
    await completeDates(leer.id, [
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
    ]);
    await completeDates(correr.id, ['2026-12-14', '2026-12-16']);
    await completeDates(fumar.id, [
      '2026-12-14',
      '2026-12-15',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    await recordRelapse(fumar.id, '2026-12-16');

    // Semana actual (21 al 27, hoy jueves 24): Leer 3/4, Correr 1/2, Fumar 3/4.
    await completeDates(leer.id, ['2026-12-21', '2026-12-22', TODAY_KEY]);
    await completeHabit(correr.id, '2026-12-21');
    await recordRelapse(fumar.id, '2026-12-21');
    await completeDates(fumar.id, ['2026-12-22', '2026-12-23', TODAY_KEY]);

    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    await openView(user, 'Estadísticas');
    await screen.findByRole('heading', { name: 'Estadísticas', level: 1 });

    // Selector semanal: semana actual, sin poder avanzar al futuro.
    const selector = await screen.findByRole('region', { name: 'Selector de periodo' });
    expect(
      within(selector).getByRole('heading', {
        name: 'Semana del 21 al 27 de diciembre de 2026',
        level: 2,
      }),
    ).toBeInTheDocument();
    expect(within(selector).getByText('Periodo actual')).toBeInTheDocument();
    expect(within(selector).getByRole('button', { name: 'Semana anterior' })).toBeEnabled();
    expect(within(selector).getByRole('button', { name: 'Semana siguiente' })).toBeDisabled();

    // Resumen: 7 de 10 completados (70 %) frente a 13 de 17 (76 %) de la semana anterior.
    const summary = await screen.findByRole('region', { name: 'Resumen de estadísticas' });
    const compliance = statCard(summary, 'Cumplimiento');
    expect(compliance).toHaveTextContent('70 %');
    expect(compliance).toHaveTextContent('7 de 10 completados');

    const comparison = statCard(summary, 'Comparación');
    expect(comparison).toHaveTextContent('-6 pts');
    expect(comparison).toHaveTextContent('vs. semana anterior');
    expect(comparison).toHaveTextContent('6 completados menos');

    const activity = statCard(summary, 'Actividad');
    expect(activity).toHaveTextContent(/3\s*hábitos/);
    expect(activity).toHaveTextContent('3 sin completar · 1 recaída');

    // Rankings del periodo.
    const consistent = rankingItems('Hábitos más constantes');
    expect(consistent).toHaveLength(3);
    expect(consistent[0]).toHaveTextContent('Leer');
    expect(consistent[0]).toHaveTextContent('75 %');
    expect(consistent[1]).toHaveTextContent('Dejar de fumar');
    expect(consistent[2]).toHaveTextContent('Correr');
    expect(consistent[2]).toHaveTextContent('50 %');

    const difficult = rankingItems('Hábitos más difíciles');
    expect(difficult[0]).toHaveTextContent('Correr');
    expect(difficult[0]).toHaveTextContent('50 %');
    expect(difficult[2]).toHaveTextContent('Dejar de fumar');

    // Desglose por hábito con comparación frente a la semana anterior.
    const leerRow = habitStatRow('Leer');
    expect(leerRow).toHaveTextContent('3 de 4');
    expect(leerRow).toHaveTextContent('75 %');
    expect(leerRow).toHaveTextContent('+4 pts');
    const correrRow = habitStatRow('Correr');
    expect(correrRow).toHaveTextContent('1 de 2');
    expect(correrRow).toHaveTextContent('-17 pts');
    const fumarRow = habitStatRow('Dejar de fumar');
    expect(fumarRow).toHaveTextContent('1 recaída');
    expect(fumarRow).toHaveTextContent('-11 pts');

    // Gráfico interactivo: la barra actual está seleccionada y muestra su detalle.
    let chart = screen.getByRole('region', { name: 'Evolución histórica' });
    let chartGroup = within(chart).getByRole('group', { name: 'Gráfico de evolución' });
    const bars = within(chartGroup).getAllByRole('button');
    expect(bars).toHaveLength(8);
    expect(bars[7]).toHaveAttribute(
      'aria-label',
      'Semana del 21 al 27 de diciembre de 2026: 70 % de cumplimiento, 7 de 10 completados, periodo actual',
    );
    expect(bars[7]).toHaveAttribute('aria-pressed', 'true');
    expect(chart).toHaveTextContent('Semana del 21 al 27 de diciembre de 2026 · Periodo actual');
    expect(chart).toHaveTextContent(/70 % de cumplimiento/);
    expect(chart).toHaveTextContent(/7 de 10 completados/);
    expect(chart).toHaveTextContent('1 recaída registrada');
    expect(within(chart).getByText('Periodo seleccionado')).toBeInTheDocument();

    // Al pasar el cursor por la semana anterior se actualiza el detalle y se puede abrir.
    const previousBar = within(chartGroup).getByRole('button', {
      name: /Semana del 14 al 20 de diciembre de 2026/,
    });
    await user.hover(previousBar);
    expect(chart).toHaveTextContent(/76 % de cumplimiento/);
    expect(chart).toHaveTextContent(/13 de 17 completados/);
    await user.click(within(chart).getByRole('button', { name: 'Ver este periodo' }));

    expect(
      await screen.findByRole('heading', {
        name: 'Semana del 14 al 20 de diciembre de 2026',
        level: 2,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Volver al periodo actual' }),
    ).toBeInTheDocument();
    const previousSummary = screen.getByRole('region', { name: 'Resumen de estadísticas' });
    expect(statCard(previousSummary, 'Cumplimiento')).toHaveTextContent('76 %');
    expect(statCard(previousSummary, 'Cumplimiento')).toHaveTextContent('13 de 17 completados');

    chart = screen.getByRole('region', { name: 'Evolución histórica' });
    chartGroup = within(chart).getByRole('group', { name: 'Gráfico de evolución' });
    expect(within(chartGroup).getAllByRole('button')).toHaveLength(8);
    expect(
      within(chartGroup).getByRole('button', {
        name: /Semana del 14 al 20 de diciembre de 2026: 76 %/,
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(within(chart).getByText('Periodo seleccionado')).toBeInTheDocument();

    // Volver al periodo actual y cambiar a la vista mensual.
    await user.click(screen.getByRole('button', { name: 'Volver al periodo actual' }));
    expect(
      await screen.findByRole('heading', {
        name: 'Semana del 21 al 27 de diciembre de 2026',
        level: 2,
      }),
    ).toBeInTheDocument();
    expect(
      statCard(screen.getByRole('region', { name: 'Resumen de estadísticas' }), 'Cumplimiento'),
    ).toHaveTextContent('70 %');

    await user.click(screen.getByRole('button', { name: 'Mensual' }));
    expect(screen.getByRole('button', { name: 'Mensual' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Mes seleccionado')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Diciembre 2026', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled();
    expect(statCard(screen.getByRole('region', { name: 'Resumen de estadísticas' }), 'Comparación'))
      .toHaveTextContent('vs. mes anterior');

    const monthlyChart = screen.getByRole('region', { name: 'Evolución histórica' });
    const monthlyGroup = within(monthlyChart).getByRole('group', {
      name: 'Gráfico de evolución',
    });
    expect(within(monthlyGroup).getAllByRole('button')).toHaveLength(6);
    expect(
      within(monthlyGroup).getByRole('button', { name: /Diciembre 2026/ }),
    ).toHaveAttribute('aria-pressed', 'true');

    // El panel principal resume la semana y enlaza a Estadísticas.
    await openView(user, 'Inicio');
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    const dashboardCard = await screen.findByRole('region', {
      name: 'Estadísticas de la semana',
    });
    expect(dashboardCard).toHaveTextContent('70 %');
    expect(dashboardCard).toHaveTextContent(/7\s*\/\s*10/);
    expect(dashboardCard).toHaveTextContent('-6 pts');
    await user.click(within(dashboardCard).getByRole('button', { name: 'Ver estadísticas' }));
    await screen.findByRole('heading', { name: 'Estadísticas', level: 1 });

    // Reabrir conserva los datos y vuelve a la vista solicitada.
    unmount();
    render(<App />);
    await screen.findByRole('heading', { name: 'Estadísticas', level: 1 });
    expect(
      await screen.findByRole('region', { name: 'Resumen de estadísticas' }),
    ).toHaveTextContent('70 %');
  });

  it('muestra el estado vacío con acceso directo a Hábitos cuando aún no hay hábitos', async () => {
    await seedProfile();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });

    await openView(user, 'Estadísticas');
    expect(
      await screen.findByRole('heading', { name: 'Tus estadísticas empiezan con un hábito' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ir a mis hábitos' }));
    await screen.findByRole('heading', { name: 'Hábitos', level: 1 });
    expect(await screen.findByText('Aún no tienes hábitos')).toBeInTheDocument();
  });

  it('gestiona periodos sin datos y permite volver al periodo actual', async () => {
    const ana = await seedProfile();
    await seedHabit(ana.id, LEER, TODAY_KEY);

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Estadísticas');
    await screen.findByRole('heading', { name: 'Estadísticas', level: 1 });

    const summary = await screen.findByRole('region', { name: 'Resumen de estadísticas' });
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('—');
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('Sin datos en este periodo');
    expect(statCard(summary, 'Comparación')).toHaveTextContent('—');
    expect(statCard(summary, 'Comparación')).toHaveTextContent('sin datos comparables');

    const noData = screen.getByRole('region', { name: 'Periodo sin datos' });
    expect(within(noData).getByRole('heading', { name: 'Sin datos en este periodo' })).toBeInTheDocument();
    const chart = screen.getByRole('region', { name: 'Evolución histórica' });
    expect(chart).toHaveTextContent('Sin datos en este periodo');
    expect(
      within(chart).getByRole('button', {
        name: /Semana del 21 al 27 de diciembre de 2026: sin datos, periodo actual/,
      }),
    ).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(
      await screen.findByRole('heading', {
        name: 'Semana del 14 al 20 de diciembre de 2026',
        level: 2,
      }),
    ).toBeInTheDocument();
    const previousSelector = screen.getByRole('region', { name: 'Selector de periodo' });
    expect(
      within(previousSelector).getByRole('button', { name: 'Volver al periodo actual' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Periodo sin datos' })).toBeInTheDocument();

    await user.click(
      within(previousSelector).getByRole('button', { name: 'Volver al periodo actual' }),
    );
    expect(
      await screen.findByRole('heading', {
        name: 'Semana del 21 al 27 de diciembre de 2026',
        level: 2,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Periodo actual')).toBeInTheDocument();
  });

  it('aísla las estadísticas entre perfiles y las conserva al reabrir', async () => {
    const ana = await seedProfile('Ana');
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    const leer = await seedHabit(ana.id, LEER);
    const correr = await seedHabit(luis.id, CORRER);

    // Ana: 2 de 4 días completados (50 %). Luis: 4 de 4 (100 %).
    await completeDates(leer.id, ['2026-12-21', TODAY_KEY]);
    await completeDates(correr.id, ['2026-12-21', '2026-12-22', '2026-12-23', TODAY_KEY]);

    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Estadísticas');
    await screen.findByRole('heading', { name: 'Estadísticas', level: 1 });

    let summary = await screen.findByRole('region', { name: 'Resumen de estadísticas' });
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('50 %');
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('2 de 4 completados');
    expect(await screen.findByRole('heading', { name: 'Leer', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Correr', level: 3 })).not.toBeInTheDocument();
    expect(habitStatRow('Leer')).toHaveTextContent('2 de 4');

    // Cambiar a Luis muestra solo sus estadísticas.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Ana. Cambiar de perfil' }),
    );
    const menu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(menu).getByRole('menuitemradio', { name: 'Luis' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    expect(await screen.findByRole('heading', { name: 'Correr', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Leer', level: 3 })).not.toBeInTheDocument();
    summary = screen.getByRole('region', { name: 'Resumen de estadísticas' });
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('100 %');
    // Correr solo se programa lunes, miércoles y viernes: 2 de 2 días programados.
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('2 de 2 completados');
    expect(habitStatRow('Correr')).toHaveTextContent('100 %');

    // Volver a Ana y reabrir la app en la misma vista conserva perfil y estadísticas.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Luis. Cambiar de perfil' }),
    );
    const secondMenu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(secondMenu).getByRole('menuitemradio', { name: 'Ana' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(await screen.findByRole('heading', { name: 'Leer', level: 3 })).toBeInTheDocument();

    unmount();
    render(<App />);
    await screen.findByRole('heading', { name: 'Estadísticas', level: 1 });
    summary = await screen.findByRole('region', { name: 'Resumen de estadísticas' });
    expect(statCard(summary, 'Cumplimiento')).toHaveTextContent('50 %');
    expect(await screen.findByRole('heading', { name: 'Leer', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Correr', level: 3 })).not.toBeInTheDocument();
  });
});
