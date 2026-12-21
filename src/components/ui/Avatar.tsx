import type { CSSProperties } from 'react';
import { cn } from '@/core/utils/cn';
import { getProfileColor, type ProfileColorId } from '@/features/profiles/types';

const sizeClasses = {
  xs: 'size-8 rounded-lg text-base',
  sm: 'size-9 rounded-xl text-lg',
  md: 'size-11 rounded-xl text-xl',
  lg: 'size-14 rounded-2xl text-2xl',
  xl: 'size-20 rounded-[1.75rem] text-4xl',
} as const;

export type AvatarSize = keyof typeof sizeClasses;

export interface AvatarProps {
  avatar: string;
  color: ProfileColorId;
  size?: AvatarSize;
  className?: string;
}

/** Avatar decorativo del perfil: el nombre siempre se muestra como texto aparte. */
export function Avatar({ avatar, color, size = 'md', className }: AvatarProps) {
  const palette = getProfileColor(color);
  return (
    <span
      aria-hidden="true"
      className={cn(
        'hf-avatar inline-flex shrink-0 select-none items-center justify-center leading-none',
        sizeClasses[size],
        className,
      )}
      style={{ '--hf-avatar-color': palette.hex } as CSSProperties}
    >
      {avatar}
    </span>
  );
}
