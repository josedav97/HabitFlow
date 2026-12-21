import { Loader2 } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/core/utils/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'danger-ghost'
  | 'inverse'
  | 'on-brand';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700 hover:shadow-brand-700/30 dark:hover:bg-brand-500',
  secondary:
    'bg-surface text-ink-soft shadow-sm ring-1 ring-line hover:bg-surface-muted hover:text-ink hover:ring-line-strong',
  ghost: 'text-ink-muted hover:bg-surface-strong hover:text-ink',
  danger:
    'bg-rose-600 text-white shadow-lg shadow-rose-600/25 hover:bg-rose-700 dark:hover:bg-rose-500',
  'danger-ghost': 'text-danger hover:bg-danger-soft',
  inverse: 'bg-white text-brand-700 shadow-lg shadow-brand-950/15 hover:bg-brand-50',
  'on-brand': 'bg-white/10 text-white ring-1 ring-white/25 backdrop-blur hover:bg-white/20',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-[13px]',
  md: 'h-11 rounded-xl px-5 text-sm',
  lg: 'h-12 rounded-xl px-6 text-[15px]',
  icon: 'size-11 rounded-xl',
  'icon-sm': 'size-9 rounded-lg',
};

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Texto que se muestra mientras `loading` es true. Si se omite, se mantiene el contenido. */
  loadingLabel?: string;
  children?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingLabel,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center gap-2 font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          {loadingLabel ? <span>{loadingLabel}</span> : children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
