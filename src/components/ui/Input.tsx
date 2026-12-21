import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/core/utils/cn';

export interface InputProps extends ComponentPropsWithRef<'input'> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        'h-12 w-full rounded-xl border bg-surface px-4 text-[15px] font-medium text-ink shadow-sm outline-none transition-all duration-200 placeholder:font-normal placeholder:text-ink-faint',
        invalid
          ? 'border-danger/45 ring-4 ring-danger/10 focus:border-danger focus:ring-danger/15'
          : 'border-line hover:border-line-strong focus:border-accent focus:ring-4 focus:ring-accent/15',
        className,
      )}
      {...props}
    />
  );
}
