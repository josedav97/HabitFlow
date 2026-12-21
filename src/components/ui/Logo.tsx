import { Waves } from 'lucide-react';
import { cn } from '@/core/utils/cn';

export interface LogoProps {
  compact?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}

export function Logo({ compact = false, tone = 'light', className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-400 to-brand-700 text-white shadow-lg shadow-brand-600/25">
        <Waves aria-hidden="true" className="size-5" strokeWidth={2.4} />
      </span>
      {compact ? null : (
        <span
          className={cn(
            'text-[19px] font-extrabold tracking-tight',
            tone === 'dark' ? 'text-white' : 'text-ink',
          )}
        >
          Habit<span className={tone === 'dark' ? 'text-brand-200' : 'text-accent'}>Flow</span>
        </span>
      )}
    </span>
  );
}
