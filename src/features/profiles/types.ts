export const PROFILE_COLORS = [
  { id: 'violet', label: 'Violeta', hex: '#7c5cff', soft: '#efeaff' },
  { id: 'blue', label: 'Azul', hex: '#3b82f6', soft: '#e6f0ff' },
  { id: 'teal', label: 'Turquesa', hex: '#0d9488', soft: '#dff5f1' },
  { id: 'emerald', label: 'Esmeralda', hex: '#16a34a', soft: '#e3f6e8' },
  { id: 'amber', label: 'Ámbar', hex: '#d97706', soft: '#fdf0dc' },
  { id: 'rose', label: 'Rosa', hex: '#e11d48', soft: '#ffe6ec' },
  { id: 'fuchsia', label: 'Fucsia', hex: '#c026d3', soft: '#f9e5fb' },
  { id: 'slate', label: 'Pizarra', hex: '#475569', soft: '#e9edf3' },
] as const;

export type ProfileColor = (typeof PROFILE_COLORS)[number];
export type ProfileColorId = ProfileColor['id'];

export const PROFILE_AVATARS = [
  '🌱',
  '🌿',
  '🌊',
  '🔥',
  '⭐',
  '🌙',
  '☀️',
  '🍃',
  '🦊',
  '🐢',
  '🐝',
  '🦋',
  '🐬',
  '🦉',
  '🐼',
  '🚀',
  '🎯',
  '💎',
  '🧠',
  '🎨',
  '📚',
  '🏃',
  '🧘',
  '💪',
] as const;

export const PROFILE_NAME_MAX_LENGTH = 30;
export const DEFAULT_PROFILE_AVATAR = '🌱';
export const DEFAULT_PROFILE_COLOR: ProfileColorId = 'violet';

export interface Profile {
  id: string;
  name: string;
  /** Nombre normalizado en minúsculas; garantiza unicidad sin distinguir mayúsculas. */
  nameKey: string;
  avatar: string;
  color: ProfileColorId;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileInput {
  name: string;
  avatar: string;
  color: ProfileColorId;
}

export type ProfileField = 'name' | 'avatar' | 'color';
export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;

export function getProfileColor(id: ProfileColorId): ProfileColor {
  return PROFILE_COLORS.find((color) => color.id === id) ?? PROFILE_COLORS[0];
}
