import { CheckCircle2, Palette } from 'lucide-react';
import { useTheme } from '../useTheme';
import { ThemeSelector } from './ThemeSelector';

/** Tarjeta del panel principal para elegir el tema claro, oscuro o del sistema. */
export function AppearanceCard() {
  const { preference, resolvedTheme } = useTheme();

  const summary =
    preference === 'system'
      ? `Siguiendo al sistema · ahora en modo ${resolvedTheme === 'dark' ? 'oscuro' : 'claro'}`
      : resolvedTheme === 'dark'
        ? 'Modo oscuro activado'
        : 'Modo claro activado';

  return (
    <section
      aria-labelledby="appearance-title"
      className="flex flex-col rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Palette aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 id="appearance-title" className="text-base font-bold text-ink">
            Apariencia
          </h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            Elige cómo se ve HabitFlow en este dispositivo.
          </p>
        </div>
      </div>

      <div className="mt-5 flex-1">
        <ThemeSelector />
      </div>

      <p
        aria-live="polite"
        className="mt-4 flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-xs font-medium text-ink-muted"
      >
        <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0 text-success" />
        {summary}
      </p>
    </section>
  );
}
