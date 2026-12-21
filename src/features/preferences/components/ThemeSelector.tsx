import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import type { ThemePreference } from '@/core/storage/preferences';
import { useTheme } from '../useTheme';

interface ThemeOption {
  id: ThemePreference;
  label: string;
  icon: LucideIcon;
}

const OPTIONS: readonly ThemeOption[] = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Oscuro', icon: Moon },
  { id: 'system', label: 'Sistema', icon: Monitor },
];

/** Mini maqueta decorativa que ilustra cada tema con sus colores reales. */
function MiniTheme({ variant }: { variant: 'light' | 'dark' }) {
  const dark = variant === 'dark';
  return (
    <span className={cn('absolute inset-0 flex', dark ? 'bg-[#0a0a13]' : 'bg-[#f5f5fa]')}>
      <span
        className={cn(
          'flex h-full w-1/4 flex-col gap-1 border-r p-1.5',
          dark ? 'border-[#26263b] bg-[#13131f]' : 'border-[#e4e7ef] bg-white',
        )}
      >
        <span className="size-1.5 rounded-full bg-[#7c5cff]" />
        <span className={cn('h-1 w-full rounded-full', dark ? 'bg-[#3a3a57]' : 'bg-[#e2e8f0]')} />
        <span className={cn('h-1 w-2/3 rounded-full', dark ? 'bg-[#26263b]' : 'bg-[#eef0f5]')} />
      </span>
      <span className="flex flex-1 flex-col justify-center gap-1.5 p-2">
        <span className={cn('h-1.5 w-3/4 rounded-full', dark ? 'bg-[#e4e4f4]' : 'bg-[#1e293b]')} />
        <span className={cn('h-1 w-full rounded-full', dark ? 'bg-[#3a3a57]' : 'bg-[#cbd5e1]')} />
        <span className={cn('h-1 w-1/2 rounded-full', dark ? 'bg-[#26263b]' : 'bg-[#e2e8f0]')} />
      </span>
    </span>
  );
}

function ThemePreview({ id }: { id: ThemePreference }) {
  return (
    <span
      aria-hidden="true"
      className="relative block h-[72px] overflow-hidden rounded-xl border border-black/5 shadow-inner dark:border-white/10"
    >
      {id === 'system' ? (
        <>
          <span className="absolute inset-0" style={{ clipPath: 'inset(0 50% 0 0)' }}>
            <MiniTheme variant="light" />
          </span>
          <span className="absolute inset-0" style={{ clipPath: 'inset(0 0 0 50%)' }}>
            <MiniTheme variant="dark" />
          </span>
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-black/15 to-white/25" />
        </>
      ) : (
        <MiniTheme variant={id} />
      )}
    </span>
  );
}

/** Selector de tema con radios nativos (navegables con teclado y accesibles). */
export function ThemeSelector() {
  const { preference, setPreference } = useTheme();

  return (
    <fieldset>
      <legend className="sr-only">Tema de la interfaz</legend>
      <div className="grid grid-cols-3 gap-2.5">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = preference === option.id;
          return (
            <label key={option.id} className="block cursor-pointer">
              <input
                type="radio"
                name="theme-preference"
                value={option.id}
                checked={selected}
                onChange={(event) => {
                  const rect = event.currentTarget.closest('label')?.getBoundingClientRect();
                  setPreference(
                    option.id,
                    rect
                      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
                      : undefined,
                  );
                }}
                className="peer sr-only"
              />
              <span className="block rounded-2xl border border-line bg-surface-muted/60 p-2 transition-all duration-200 hover:border-line-strong peer-checked:border-accent-line peer-checked:bg-accent-soft peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface">
                <ThemePreview id={option.id} />
                <span
                  className={cn(
                    'mt-2 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors',
                    selected ? 'text-accent-strong' : 'text-ink-muted',
                  )}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {option.label}
                  {selected ? (
                    <Check
                      aria-hidden="true"
                      className="size-3.5 animate-pop"
                      strokeWidth={3}
                    />
                  ) : null}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
