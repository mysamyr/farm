import { ERROR, type GameId } from '@game/shared/constants';
import type {
  FavoriteGames,
  PlayerIdentity,
  Profile,
  UserPreferences,
} from '@game/shared/types';

const PROFILE_URL = '/api/profile';

export async function fetchFavoriteGames(
  signal: AbortSignal
): Promise<FavoriteGames> {
  const response = await fetch(`${PROFILE_URL}/favorites`, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch favorites: ${response.status}`);
  }
  return (await response.json()) as FavoriteGames;
}

export async function setGameFavorite(
  gameId: GameId,
  favorite: boolean
): Promise<void> {
  const response = await fetch(`${PROFILE_URL}/favorites/${gameId}`, {
    method: favorite ? 'PUT' : 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Failed to save favorite: ${response.status}`);
  }
}

export type SaveUsernameResult =
  { ok: true; profile: PlayerIdentity } | { ok: false; error: ERROR };

export async function fetchProfile(signal: AbortSignal): Promise<Profile> {
  const response = await fetch(PROFILE_URL, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch profile: ${response.status}`);
  }
  return (await response.json()) as Profile;
}

export async function savePreferences(
  preferences: Partial<UserPreferences>,
  signal: AbortSignal
): Promise<void> {
  const response = await fetch(`${PROFILE_URL}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences),
    signal,
  });
  if (!response.ok) {
    throw new Error(`Failed to save preferences: ${response.status}`);
  }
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
    return { ok: true, profile: (await response.json()) as PlayerIdentity };
  }

  if (response.status === 400 || response.status === 409) {
    const body = (await response.json()) as { error?: unknown };
    const error = Object.values(ERROR).find(code => code === body.error);
    if (error) return { ok: false, error };
  }
  throw new Error(`Failed to save username: ${response.status}`);
}
