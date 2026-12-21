import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/core/utils/cn';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  invalid?: boolean;
}

export function Textarea({ invalid = false, className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full resize-none rounded-xl border bg-surface px-4 py-3 text-[15px] font-medium leading-relaxed text-ink shadow-sm outline-none transition-all duration-200 placeholder:font-normal placeholder:text-ink-faint',
        invalid
          ? 'border-danger/45 ring-4 ring-danger/10 focus:border-danger focus:ring-danger/15'
          : 'border-line hover:border-line-strong focus:border-accent focus:ring-4 focus:ring-accent/15',
        className,
      )}
      {...props}
    />
  );
}
