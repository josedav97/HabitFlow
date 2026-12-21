import { AlertCircle, ArrowRight, ShieldCheck, Sparkles, UserPlus, Users, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/features/preferences/components/ThemeToggle';
import { ProfileServiceError } from '../profileService';
import { hasErrors, validateProfileInput } from '../profileValidation';
import { useProfiles } from '../useProfiles';
import {
  DEFAULT_PROFILE_AVATAR,
  DEFAULT_PROFILE_COLOR,
  type ProfileFieldErrors,
} from '../types';
import { ProfileFormFields, type ProfileFormValues } from './ProfileFormFields';

const FEATURES = [
  {
    icon: Users,
    title: 'Un perfil para cada meta',
    description: 'Separa tu progreso personal, familiar o de proyecto. Los datos nunca se mezclan.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacidad por diseño',
    description: 'Todo se guarda en este dispositivo con IndexedDB. Sin cuentas ni servidores.',
  },
  {
    icon: Zap,
    title: 'Listo en segundos',
    description: 'Elige nombre, avatar y color, y empieza a organizar tus hábitos.',
  },
] as const;

export interface OnboardingProps {
  /** Se invoca tras crear el primer perfil (p. ej. para llevar al panel principal). */
  onCreated?: () => void;
}

export function Onboarding({ onCreated }: OnboardingProps) {
  const { createProfile } = useProfiles();
  const [values, setValues] = useState<ProfileFormValues>({
    name: '',
    avatar: DEFAULT_PROFILE_AVATAR,
    color: DEFAULT_PROFILE_COLOR,
  });
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (patch: Partial<ProfileFormValues>) => {
    setValues((previous) => ({ ...previous, ...patch }));
    setErrors((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(patch) as Array<keyof ProfileFormValues>) {
        delete next[key];
      }
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validateProfileInput(values);
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors);
      setFormError(null);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      await createProfile(values, { activate: true });
      onCreated?.();
    } catch (cause) {
      if (cause instanceof ProfileServiceError) {
        setErrors(cause.fieldErrors);
        setFormError(
          Object.keys(cause.fieldErrors).length === 0 ? cause.message : null,
        );
      } else {
        setFormError('No se pudo crear el perfil. Inténtalo de nuevo.');
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-canvas text-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-36 -top-44 size-[540px] rounded-full bg-brand-300/40 blur-3xl animate-float dark:bg-brand-600/25" />
        <div className="absolute -right-28 top-20 size-[440px] rounded-full bg-sky-200/60 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute -bottom-48 left-1/3 size-[480px] rounded-full bg-fuchsia-200/50 blur-3xl dark:bg-fuchsia-500/15" />
      </div>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/70 px-3 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-line backdrop-blur">
              <ShieldCheck aria-hidden="true" className="size-3.5 text-success" />
              Datos 100 % locales
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-14">
          <section className="animate-fade-in">
            <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-accent-strong ring-1 ring-accent-line">
              <Sparkles aria-hidden="true" className="size-3.5" />
              Empieza hoy
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
              Pequeños hábitos,
              <span className="block bg-linear-to-r from-brand-600 via-brand-500 to-fuchsia-500 bg-clip-text pb-1 text-transparent dark:from-brand-300 dark:via-brand-400 dark:to-fuchsia-400">
                grandes cambios.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              HabitFlow te ayuda a construir rutinas que duran y a dejar atrás las que ya no te
              suman. Sin cuentas, sin nubes y sin distracciones: todo tu progreso vive en este
              dispositivo.
            </p>

            <ul className="mt-8 space-y-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title} className="flex items-start gap-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-surface text-accent shadow-card ring-1 ring-line">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">{feature.title}</h2>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                        {feature.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="onboarding-title" className="animate-scale-in">
            <div className="rounded-[32px] border border-line bg-surface/85 p-6 shadow-card-lg backdrop-blur-xl sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <UserPlus aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h2 id="onboarding-title" className="text-xl font-bold tracking-tight text-ink">
                    Crea tu primer perfil
                  </h2>
                  <p className="text-sm text-ink-muted">
                    Podrás añadir más perfiles cuando quieras.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <ProfileFormFields
                  idPrefix="onboarding"
                  values={values}
                  errors={errors}
                  disabled={submitting}
                  onChange={handleChange}
                />

                {formError ? (
                  <p
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger-strong"
                  >
                    <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span>{formError}</span>
                  </p>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  className="mt-6 w-full"
                  loading={submitting}
                  loadingLabel="Creando tu espacio…"
                >
                  Crear mi perfil
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
              </form>
            </div>
          </section>
        </main>

        <footer className="pb-2 text-center text-xs leading-relaxed text-ink-faint">
          Tus datos se guardan solo en este dispositivo y nunca se envían a un servidor.
        </footer>
      </div>
    </div>
  );
}
