import { Moon, Sun } from 'lucide-react';
import type { MouseEvent } from 'react';
import { cn } from '@/core/utils/cn';
import { useTheme } from '../useTheme';

export interface ThemeToggleProps {
  className?: string;
}

/**
 * Botón compacto para alternar entre claro y oscuro. Si la preferencia era
 * 'system', el primer clic fija explícitamente el tema contrario al actual.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setPreference } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const label = isDark ? 'Activar modo claro' : 'Activar modo oscuro';

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPreference(isDark ? 'light' : 'dark', {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface text-ink-muted shadow-card transition-all duration-200 hover:border-line-strong hover:text-ink active:scale-95',
        className,
      )}
    >
      <Sun
        aria-hidden="true"
        className={cn(
          'absolute size-[18px] transition-all duration-300',
          isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          'absolute size-[18px] transition-all duration-300',
          isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
    </button>
  );
}
