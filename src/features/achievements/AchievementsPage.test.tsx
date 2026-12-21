import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { getAllByIndex, resetDatabase } from '@/core/db/database';
import { savePreferences } from '@/core/storage/preferences';
import {
  completeHabit,
  createHabit,
} from '@/features/habits/habitService';
import type { HabitInput } from '@/features/habits/types';
import { createProfile } from '@/features/profiles/profileService';
import type { Profile } from '@/features/profiles/types';
import type { Achievement } from './types';

type User = ReturnType<typeof userEvent.setup>;

// Lunes 21 de diciembre de 2026 a las 10:00 (hora local).
const TODAY_KEY = '2026-12-21';
const FIXED_NOW = new Date(2026, 11, 21, 10, 0, 0);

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
  frequency: { type: 'daily' },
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

async function seedProfile(name = 'Ana'): Promise<Profile> {
  const profile = await createProfile({ name, avatar: '🌱', color: 'violet' });
  savePreferences({ activeProfileId: profile.id });
  return profile;
}

async function openView(user: User, name: 'Inicio' | 'Hábitos' | 'Logros'): Promise<void> {
  await user.click(screen.getAllByRole('link', { name })[0]);
}

function badgeCard(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title, level: 3 });
  const card = heading.closest('li');
  if (!card) throw new Error(`No se encontró la insignia ${title}`);
  return card;
}

function habitStreakCard(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { name, level: 3 });
  const card = heading.closest('li');
  if (!card) throw new Error(`No se encontró la tarjeta de racha de ${name}`);
  return card;
}

function statCard(
  summary: HTMLElement,
  name: 'Racha actual' | 'Récord personal' | 'Insignias',
): HTMLElement {
  const heading = within(summary).getByRole('heading', { name });
  const card = heading.closest('article');
  if (!card) throw new Error(`No se encontró la tarjeta de ${name}`);
  return card;
}

describe('HabitFlow — gamificación (integración)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(FIXED_NOW);
    await resetDatabase();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await resetDatabase();
  });

  it('muestra rachas, récords e insignias y notifica un logro nuevo al completar el día', async () => {
    const ana = await seedProfile();
    const leer = await createHabit(ana.id, LEER);
    await completeHabit(leer.id, '2026-12-19');
    await completeHabit(leer.id, '2026-12-20');

    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Logros');
    await screen.findByRole('heading', { name: 'Logros', level: 1 });

    const summary = await screen.findByRole('region', { name: 'Resumen de logros' });
    expect(statCard(summary, 'Racha actual')).toHaveTextContent(/2\s*días/);
    expect(statCard(summary, 'Racha actual')).toHaveTextContent('«Leer»');
    expect(statCard(summary, 'Récord personal')).toHaveTextContent(/2\s*días/);
    expect(statCard(summary, 'Insignias')).toHaveTextContent(/0\s*\/\s*8/);
    expect(statCard(summary, 'Insignias')).toHaveTextContent('Aún sin insignias');

    // La insignia de 3 días aún está bloqueada y muestra el progreso real.
    const badges = screen.getByRole('region', { name: 'Insignias' });
    const firstBadge = within(badges).getByRole('heading', { name: 'Primer impulso' }).closest('li');
    expect(firstBadge).not.toBeNull();
    if (!firstBadge) throw new Error('Insignia no encontrada');
    expect(within(firstBadge as HTMLElement).getByText('Bloqueada')).toBeInTheDocument();
    expect(firstBadge).toHaveTextContent(/Mejor racha: 2 de 3 días/);
    expect(
      within(firstBadge as HTMLElement).getByRole('progressbar', {
        name: 'Progreso de la insignia Primer impulso',
      }),
    ).toHaveAttribute('aria-valuenow', '2');

    const streaks = screen.getByRole('region', { name: 'Rachas por hábito' });
    const leerCard = within(streaks).getByRole('heading', { name: 'Leer' }).closest('li');
    expect(leerCard).not.toBeNull();
    expect(leerCard).toHaveTextContent(/Racha actual/);
    expect(leerCard).toHaveTextContent(/Récord personal/);
    expect(leerCard).toHaveTextContent(/2\s*días/);
    expect(leerCard).toHaveTextContent('Aún sin insignias');

    // En Hábitos también se ve la racha y el récord del día.
    await openView(user, 'Hábitos');
    await screen.findByRole('heading', { name: 'Hábitos', level: 1 });
    expect(await screen.findByText('Racha de 2 días')).toBeInTheDocument();
    expect(screen.getByText('Récord: 2 días')).toBeInTheDocument();

    // Completar hoy alcanza los 3 días y desbloquea la insignia con aviso.
    await user.click(screen.getByRole('button', { name: 'Marcar «Leer» como hecho hoy' }));
    expect(
      await screen.findByText(
        '¡Logro desbloqueado! «Leer»: Primer impulso (3 días seguidos).',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('Racha de 3 días')).toBeInTheDocument();
    expect(screen.getByText('Récord: 3 días')).toBeInTheDocument();

    const stored = await getAllByIndex<Achievement>('achievements', 'by-profile', ana.id);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      profileId: ana.id,
      habitId: leer.id,
      key: 'streak:3',
      thresholdDays: 3,
    });

    // La página de Logros refleja el logro conseguido y su fecha.
    await openView(user, 'Logros');
    const updatedSummary = await screen.findByRole('region', { name: 'Resumen de logros' });
    expect(statCard(updatedSummary, 'Racha actual')).toHaveTextContent(/3\s*días/);
    expect(statCard(updatedSummary, 'Récord personal')).toHaveTextContent(/3\s*días/);
    expect(statCard(updatedSummary, 'Insignias')).toHaveTextContent(/1\s*\/\s*8/);
    expect(statCard(updatedSummary, 'Insignias')).toHaveTextContent('1 logro conseguido');

    const unlockedBadge = badgeCard('Primer impulso');
    expect(within(unlockedBadge).getByText('Conseguida')).toBeInTheDocument();
    expect(within(unlockedBadge).getByText('Conseguida el 21 dic 2026')).toBeInTheDocument();
    expect(within(unlockedBadge).getByText('En «Leer»')).toBeInTheDocument();
    expect(habitStreakCard('Leer')).toHaveTextContent('3 d');

    // El panel principal resume los logros y enlaza a la página.
    await openView(user, 'Inicio');
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    const dashboardCard = await screen.findByRole('region', { name: 'Logros y rachas' });
    expect(dashboardCard).toHaveTextContent(/1\s*\/\s*8/);
    await user.click(within(dashboardCard).getByRole('button', { name: 'Ver mis logros' }));
    await screen.findByRole('heading', { name: 'Logros', level: 1 });

    // Reabrir la aplicación conserva el logro sin volver a notificarlo.
    unmount();
    window.location.hash = '';
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Logros');
    const reopenedSummary = await screen.findByRole('region', { name: 'Resumen de logros' });
    expect(statCard(reopenedSummary, 'Insignias')).toHaveTextContent(/1\s*\/\s*8/);
    expect(within(badgeCard('Primer impulso')).getByText('Conseguida')).toBeInTheDocument();
    expect(screen.queryByText(/¡Logro desbloqueado!/)).not.toBeInTheDocument();
    expect(await getAllByIndex<Achievement>('achievements', 'by-profile', ana.id)).toHaveLength(1);
  });

  it('acompaña con mensajes comprensivos ante una recaída y conserva el récord', async () => {
    const ana = await seedProfile();
    const fumar = await createHabit(ana.id, FUMAR);
    await completeHabit(fumar.id, '2026-12-18');
    await completeHabit(fumar.id, '2026-12-19');
    await completeHabit(fumar.id, '2026-12-20');

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Hábitos');
    await screen.findByRole('heading', { name: 'Hábitos', level: 1 });

    expect(await screen.findByText('Racha de 3 días')).toBeInTheDocument();
    expect(screen.getByText('Récord: 3 días')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Registrar recaída en «Dejar de fumar»' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Registrar una recaída?' });
    expect(
      within(dialog).getByText(/no borra tu progreso: forma parte del proceso/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Llevas 3 días de racha. Este tropiezo no borra tu camino: mañana puedes retomarlo con calma.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Registrar recaída' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(
      await screen.findByText('Recaída registrada. Mañana es un nuevo comienzo.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Recaída hoy')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Un tropiezo no borra tu camino: ya sumaste 3 días seguidos. Mañana puedes retomarlo con calma.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Récord: 3 días')).toBeInTheDocument();
    expect(screen.queryByText('Racha de 3 días')).not.toBeInTheDocument();

    // La insignia ya conseguida se conserva y el mensaje se adapta al bache.
    await openView(user, 'Logros');
    const summary = await screen.findByRole('region', { name: 'Resumen de logros' });
    expect(statCard(summary, 'Racha actual')).toHaveTextContent(/0\s*días/);
    expect(statCard(summary, 'Récord personal')).toHaveTextContent(/3\s*días/);
    expect(statCard(summary, 'Insignias')).toHaveTextContent(/1\s*\/\s*8/);
    expect(within(badgeCard('Primer impulso')).getByText('Conseguida')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Mensaje motivacional' })).getByText(
        'Los tropiezos no borran lo que has construido: tu récord es de 3 días. Hoy es un buen día para volver a empezar.',
      ),
    ).toBeInTheDocument();
    expect(habitStreakCard('Dejar de fumar')).toHaveTextContent(/Récord personal/);
    expect(habitStreakCard('Dejar de fumar')).toHaveTextContent('3 d');

    // Deshacer la recaída recupera la racha viva (hoy aún está pendiente).
    await openView(user, 'Hábitos');
    await screen.findByRole('heading', { name: 'Hábitos', level: 1 });
    await user.click(
      screen.getByRole('button', { name: 'Deshacer recaída de «Dejar de fumar»' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Marcar «Dejar de fumar» como día limpio hoy' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Racha de 3 días')).toBeInTheDocument();
    expect(
      await getAllByIndex<Achievement>('achievements', 'by-profile', ana.id),
    ).toHaveLength(1);
  });

  it('aísla rachas y logros entre perfiles y los guarda en el perfil correspondiente', async () => {
    const ana = await seedProfile('Ana');
    const luis = await createProfile({ name: 'Luis', avatar: '🦊', color: 'blue' });
    const leer = await createHabit(ana.id, LEER);
    const correr = await createHabit(luis.id, CORRER);
    await completeHabit(leer.id, '2026-12-19');
    await completeHabit(leer.id, '2026-12-20');
    await completeHabit(leer.id, TODAY_KEY);
    await completeHabit(correr.id, '2026-12-19');
    await completeHabit(correr.id, '2026-12-20');

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Logros');
    const anaSummary = await screen.findByRole('region', { name: 'Resumen de logros' });
    expect(statCard(anaSummary, 'Insignias')).toHaveTextContent(/1\s*\/\s*8/);
    expect(within(badgeCard('Primer impulso')).getByText('Conseguida')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Leer', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Correr', level: 3 })).not.toBeInTheDocument();

    expect(await getAllByIndex<Achievement>('achievements', 'by-profile', ana.id)).toHaveLength(1);
    expect(await getAllByIndex<Achievement>('achievements', 'by-profile', luis.id)).toEqual([]);

    // Cambiar a Luis muestra sus propios datos: sin logros de Ana.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Ana. Cambiar de perfil' }),
    );
    const menu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(menu).getByRole('menuitemradio', { name: 'Luis' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    expect(await screen.findByRole('heading', { name: 'Correr', level: 3 })).toBeInTheDocument();
    const luisSummary = screen.getByRole('region', { name: 'Resumen de logros' });
    expect(statCard(luisSummary, 'Insignias')).toHaveTextContent(/0\s*\/\s*8/);
    expect(statCard(luisSummary, 'Racha actual')).toHaveTextContent(/2\s*días/);
    expect(within(badgeCard('Primer impulso')).getByText('Bloqueada')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Leer', level: 3 })).not.toBeInTheDocument();

    // Luis completa hoy: su logro se guarda solo en su perfil.
    await openView(user, 'Hábitos');
    await screen.findByRole('heading', { name: 'Hábitos', level: 1 });
    expect(await screen.findByText('Racha de 2 días')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Marcar «Correr» como hecho hoy' }));
    expect(
      await screen.findByText(
        '¡Logro desbloqueado! «Correr»: Primer impulso (3 días seguidos).',
      ),
    ).toBeInTheDocument();
    expect(await getAllByIndex<Achievement>('achievements', 'by-profile', luis.id)).toHaveLength(1);
    expect(await getAllByIndex<Achievement>('achievements', 'by-profile', ana.id)).toHaveLength(1);

    // Al volver a Ana, su hábito y su logro siguen intactos.
    await user.click(
      screen.getByRole('button', { name: 'Perfil activo: Luis. Cambiar de perfil' }),
    );
    const secondMenu = await screen.findByRole('menu', { name: 'Cambiar de perfil' });
    await user.click(within(secondMenu).getByRole('menuitemradio', { name: 'Ana' }));
    expect(
      await screen.findByRole('button', { name: 'Desmarcar «Leer» de hoy' }),
    ).toBeInTheDocument();
    await openView(user, 'Logros');
    const backSummary = await screen.findByRole('region', { name: 'Resumen de logros' });
    expect(statCard(backSummary, 'Insignias')).toHaveTextContent(/1\s*\/\s*8/);
    expect(await screen.findByRole('heading', { name: 'Leer', level: 3 })).toBeInTheDocument();
  });

  it('muestra un estado vacío con acceso directo a Hábitos cuando aún no hay hábitos', async () => {
    await seedProfile();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    await openView(user, 'Logros');

    expect(
      await screen.findByRole('heading', { name: 'Tus logros empiezan con un hábito' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ir a mis hábitos' }));
    await screen.findByRole('heading', { name: 'Hábitos', level: 1 });
    expect(await screen.findByText('Aún no tienes hábitos')).toBeInTheDocument();
  });
});
