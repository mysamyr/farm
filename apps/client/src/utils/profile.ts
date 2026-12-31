import { ERROR } from '@game/shared/constants';
import type { Profile } from '@game/shared/types';

import { LOCAL_STORAGE_KEY } from '../constants/index.js';

const PROFILE_URL = '/api/profile';

export type SaveUsernameResult =
  { ok: true; profile: Profile } | { ok: false; error: ERROR };

export async function fetchProfile(signal: AbortSignal): Promise<Profile> {
  const response = await fetch(PROFILE_URL, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch profile: ${response.status}`);
  }
  return (await response.json()) as Profile;
}

/** Rejected names are returned; unexpected failures are thrown. */
export async function saveUsername(
  username: string
): Promise<SaveUsernameResult> {
  const response = await fetch(`${PROFILE_URL}/username`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  if (response.ok) {
    return { ok: true, profile: (await response.json()) as Profile };
  }

  if (response.status === 400 || response.status === 409) {
    const body = (await response.json()) as { error?: unknown };
    const error = Object.values(ERROR).find(code => code === body.error);
    if (error) return { ok: false, error };
  }
  throw new Error(`Failed to save username: ${response.status}`);
}

/** Name chosen before accounts existed; only used to prefill the name form. */
export function readLegacyUsername(): string {
  return window.localStorage.getItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME) ?? '';
}

export function clearLegacyIdentity(): void {
  window.localStorage.removeItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME);
  window.localStorage.removeItem(LOCAL_STORAGE_KEY.LEGACY_USER_ID);
}
