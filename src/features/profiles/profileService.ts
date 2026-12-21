import { createId } from '@/core/utils/id';
import {
  deleteProfileWithData,
  selectAllProfiles,
  selectProfileById,
  selectProfileByNameKey,
  upsertProfile,
} from './profileRepository';
import {
  hasErrors,
  normalizeProfileName,
  profileNameKey,
  validateProfileInput,
} from './profileValidation';
import type { Profile, ProfileFieldErrors, ProfileInput } from './types';

export type ProfileErrorCode = 'VALIDATION' | 'DUPLICATE_NAME' | 'NOT_FOUND';

export class ProfileServiceError extends Error {
  readonly code: ProfileErrorCode;
  readonly fieldErrors: ProfileFieldErrors;

  constructor(code: ProfileErrorCode, message: string, fieldErrors: ProfileFieldErrors = {}) {
    super(message);
    this.name = 'ProfileServiceError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

function normalizeInput(input: ProfileInput): ProfileInput {
  return {
    name: normalizeProfileName(input.name),
    avatar: input.avatar,
    color: input.color,
  };
}

function assertValid(input: ProfileInput): void {
  const fieldErrors = validateProfileInput(input);
  if (hasErrors(fieldErrors)) {
    throw new ProfileServiceError('VALIDATION', 'Revisa los campos marcados.', fieldErrors);
  }
}

function duplicateNameError(): ProfileServiceError {
  return new ProfileServiceError('DUPLICATE_NAME', 'Ya existe un perfil con ese nombre.', {
    name: 'Ya existe un perfil con ese nombre.',
  });
}

function isConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'ConstraintError'
  );
}

export async function listProfiles(): Promise<Profile[]> {
  return selectAllProfiles();
}

export async function createProfile(input: ProfileInput): Promise<Profile> {
  const normalized = normalizeInput(input);
  assertValid(normalized);

  const nameKey = profileNameKey(normalized.name);
  if (await selectProfileByNameKey(nameKey)) {
    throw duplicateNameError();
  }

  const now = new Date().toISOString();
  const profile: Profile = {
    id: createId(),
    name: normalized.name,
    nameKey,
    avatar: normalized.avatar,
    color: normalized.color,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await upsertProfile(profile);
  } catch (error) {
    // El índice único `by-name-key` protege ante creaciones concurrentes.
    if (isConstraintError(error)) throw duplicateNameError();
    throw error;
  }

  return profile;
}

export async function updateProfile(id: string, input: ProfileInput): Promise<Profile> {
  const normalized = normalizeInput(input);
  assertValid(normalized);

  const existing = await selectProfileById(id);
  if (!existing) {
    throw new ProfileServiceError('NOT_FOUND', 'El perfil que intentas editar ya no existe.');
  }

  const nameKey = profileNameKey(normalized.name);
  const duplicate = await selectProfileByNameKey(nameKey);
  if (duplicate && duplicate.id !== id) {
    throw duplicateNameError();
  }

  const updated: Profile = {
    ...existing,
    name: normalized.name,
    nameKey,
    avatar: normalized.avatar,
    color: normalized.color,
    updatedAt: new Date().toISOString(),
  };

  try {
    await upsertProfile(updated);
  } catch (error) {
    if (isConstraintError(error)) throw duplicateNameError();
    throw error;
  }

  return updated;
}

export async function deleteProfile(id: string): Promise<void> {
  const deleted = await deleteProfileWithData(id);
  if (!deleted) {
    throw new ProfileServiceError('NOT_FOUND', 'El perfil que intentas eliminar ya no existe.');
  }
}
