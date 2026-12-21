import {
  BarChart3,
  CalendarDays,
  Check,
  Pencil,
  Rocket,
  Settings2,
  ShieldCheck,
  Trophy,
  Users,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { formatLongDate, formatShortDate } from '@/core/utils/date';
import { TodaySummaryCard } from '@/features/dashboard/components/TodaySummaryCard';
import { AppearanceCard } from '@/features/preferences/components/AppearanceCard';
import { ProfileFormModal } from '@/features/profiles/components/ProfileFormModal';
import { useProfiles } from '@/features/profiles/useProfiles';
import type { AppView } from '@/app/navigation';

export interface DashboardPageProps {
  onNavigate: (view: AppView) => void;
}

const ROADMAP = [
  {
    icon: CalendarDays,
    title: 'Calendario',
    description: 'Consulta tu constancia mes a mes y año a año.',
    phase: 'Fase 4',
  },
  {
    icon: Trophy,
    title: 'Logros',
    description: 'Rachas, récords e insignias por tu constancia.',
    phase: 'Fase 5',
  },
  {
    icon: BarChart3,
    title: 'Estadísticas',
    description: 'Porcentajes y evolución basados en datos reales.',
    phase: 'Fase 6',
  },
  {
    icon: WifiOff,
    title: 'Sin conexión',
    description: 'Instalación como app, recordatorios y copias de seguridad.',
    phase: 'Fase 7',
  },
] as const;

const PRIVACY_POINTS = [
  'Los perfiles, hábitos y registros viven en IndexedDB, dentro de este navegador.',
  'El perfil activo y las preferencias se recuerdan en localStorage.',
  'Nada se envía a un servidor: funciona sin cuentas ni conexión permanente.',
];

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { profiles, activeProfile } = useProfiles();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingProfile = profiles.find((profile) => profile.id === editingId) ?? null;

  if (!activeProfile) return null;

  return (
    <div className="space-y-6">
      <header>
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted">
          <CalendarDays aria-hidden="true" className="size-4 text-accent" />
          {formatLongDate()}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Hola, {activeProfile.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
          Este es tu espacio. Todo lo que registres se guardará solo en este dispositivo.
        </p>
      </header>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="relative overflow-hidden rounded-[32px] bg-linear-to-br from-brand-500 via-brand-600 to-indigo-700 p-6 text-white shadow-xl shadow-brand-700/25 sm:p-8 xl:col-span-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '22px 22px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-16 size-64 rounded-full bg-fuchsia-400/25 blur-3xl"
          />

          <div className="relative flex h-full flex-col">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ring-1 ring-white/20 backdrop-blur">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-300" />
              Perfil activo
            </span>

            <div className="mt-6 flex items-center gap-4">
              <Avatar
                avatar={activeProfile.avatar}
                color={activeProfile.color}
                size="xl"
                className="bg-white/15 ring-1 ring-white/30"
              />
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {activeProfile.name}
                </h2>
                <p className="mt-1 text-sm text-white/75">
                  En HabitFlow desde el {formatShortDate(activeProfile.createdAt)}
                </p>
              </div>
            </div>

            <p className="mt-6 max-w-lg text-sm leading-relaxed text-white/80">
              Este es el perfil que usa la aplicación ahora mismo. Cambia de perfil para mantener
              tus hábitos, registros y logros completamente separados.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              <Button variant="inverse" onClick={() => setEditingId(activeProfile.id)}>
                <Pencil aria-hidden="true" className="size-4" />
                Editar perfil
              </Button>
              <Button variant="on-brand" onClick={() => onNavigate('profiles')}>
                <Users aria-hidden="true" className="size-4" />
                Gestionar perfiles
              </Button>
            </div>
          </div>
        </section>

        <AppearanceCard />
      </div>

      <TodaySummaryCard onOpenHabits={() => onNavigate('habits')} />

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="flex flex-col rounded-[28px] border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink">Tus perfiles</h2>
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-bold text-ink-muted ring-1 ring-line">
              {profiles.length}
            </span>
          </div>

          <ul className="mt-4 flex-1 space-y-1">
            {profiles.slice(0, 4).map((profile) => {
              const isActive = profile.id === activeProfile.id;
              return (
                <li
                  key={profile.id}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl px-2.5 py-2',
                    isActive && 'bg-accent-soft',
                  )}
                >
                  <Avatar avatar={profile.avatar} color={profile.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                    {profile.name}
                  </span>
                  {isActive ? (
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent-strong">
                      Activo
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {profiles.length > 4 ? (
            <p className="mt-2 px-2.5 text-xs text-ink-faint">
              y {profiles.length - 4} {profiles.length - 4 === 1 ? 'perfil más' : 'perfiles más'}
            </p>
          ) : null}

          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-success" />
            Cada perfil guarda sus propios hábitos, registros y logros. Cambia de perfil cuando
            quieras.
          </p>

          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => onNavigate('profiles')}
          >
            <Settings2 aria-hidden="true" className="size-4" />
            Gestionar perfiles
          </Button>
        </section>

        <section className="rounded-[28px] border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <h2 className="text-base font-bold text-ink">Privacidad por diseño</h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            HabitFlow funciona por completo en tu navegador. No hay cuentas, servidores ni
            seguimiento: tus datos son tuyos.
          </p>
          <ul className="mt-4 space-y-2.5">
            {PRIVACY_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                  <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[28px] border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Rocket aria-hidden="true" className="size-5" />
            </span>
            <h2 className="text-base font-bold text-ink">Lo que viene</h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            La base ya está lista. Sobre ella se construirán las siguientes piezas:
          </p>
          <ul className="mt-4 flex-1 space-y-2.5">
            {ROADMAP.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-line-subtle bg-surface-muted/60 p-3"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-accent shadow-sm ring-1 ring-line">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                      <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-faint ring-1 ring-line">
                        {item.phase}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {editingProfile ? (
        <ProfileFormModal
          key={editingProfile.id}
          mode="edit"
          profile={editingProfile}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </div>
  );
}
