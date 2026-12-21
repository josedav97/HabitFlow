import {
  PROFILE_AVATARS,
  PROFILE_COLORS,
  PROFILE_NAME_MAX_LENGTH,
  type ProfileColorId,
  type ProfileFieldErrors,
  type ProfileInput,
} from './types';

/** Elimina espacios sobrantes y colapsa espacios internos. */
export function normalizeProfileName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Clave de unicidad: sin distinguir mayúsculas ni espacios extra. */
export function profileNameKey(name: string): string {
  return normalizeProfileName(name).toLowerCase();
}

export function isProfileAvatar(value: string): boolean {
  return (PROFILE_AVATARS as readonly string[]).includes(value);
}

export function isProfileColor(value: string): value is ProfileColorId {
  return PROFILE_COLORS.some((color) => color.id === value);
}

/** Validación compartida por la UI y el servicio (única fuente de verdad). */
export function validateProfileInput(input: ProfileInput): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  const name = normalizeProfileName(input.name);

  if (!name) {
    errors.name = 'Escribe un nombre para el perfil.';
  } else if (name.length > PROFILE_NAME_MAX_LENGTH) {
    errors.name = `El nombre no puede superar los ${PROFILE_NAME_MAX_LENGTH} caracteres.`;
  }

  if (!isProfileAvatar(input.avatar)) {
    errors.avatar = 'Elige un avatar de la lista.';
  }

  if (!isProfileColor(input.color)) {
    errors.color = 'Elige un color de la lista.';
  }

  return errors;
}

export function hasErrors(errors: ProfileFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}
