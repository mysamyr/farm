import { ERROR, LanguageCode, Theme, VALIDATION } from '@game/shared/constants';
import type {
  PlayerIdentity,
  Profile,
  UserPreferences,
} from '@game/shared/types';

import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../services/db.js';

export type UpdateUsernameResult =
  { ok: true; profile: PlayerIdentity } | { ok: false; error: ERROR };

const IDENTITY_SELECT = { id: true, username: true } as const;
const PROFILE_SELECT = {
  ...IDENTITY_SELECT,
  language: true,
  theme: true,
} as const;

function getLanguageCode(value: unknown): LanguageCode | undefined {
  return Object.values(LanguageCode).find(code => code === value);
}

function getTheme(value: unknown): Theme | undefined {
  return Object.values(Theme).find(theme => theme === value);
}

/** Trim and compose, so visually identical names are stored identically. */
function normalizeUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const username = value.trim().normalize('NFC');
  const { length } = [...username];
  return length >= VALIDATION.USER_NAME.MIN_LENGTH &&
    length <= VALIDATION.USER_NAME.MAX_LENGTH
    ? username
    : null;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PROFILE_SELECT,
  });
  if (!user) return null;

  const language = getLanguageCode(user.language);
  const theme = getTheme(user.theme);
  if (!language || !theme) throw new Error('Invalid stored user preferences');
  return { ...user, language, theme };
}

export function getPlayerIdentity(
  userId: string
): Promise<PlayerIdentity | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: IDENTITY_SELECT,
  });
}

export function parsePreferences(
  value: unknown
): Partial<UserPreferences> | null {
  if (!value || typeof value !== 'object') return null;

  const preferences: Partial<UserPreferences> = {};
  const entries = Object.entries(value);
  if (!entries.length) return null;

  for (const [key, entry] of entries) {
    if (key === 'language') {
      const language = getLanguageCode(entry);
      if (!language) return null;
      preferences.language = language;
    } else if (key === 'theme') {
      const theme = getTheme(entry);
      if (!theme) return null;
      preferences.theme = theme;
    } else {
      return null;
    }
  }
  return preferences;
}

export async function updatePreferences(
  userId: string,
  preferences: Partial<UserPreferences>
): Promise<boolean> {
  const { count } = await prisma.user.updateMany({
    where: { id: userId },
    data: preferences,
  });
  return count > 0;
}

export async function updateUsername(
  userId: string,
  value: unknown
): Promise<UpdateUsernameResult> {
  const username = normalizeUsername(value);
  if (!username) {
    return { ok: false, error: ERROR.INVALID_PLAYER_NAME_LENGTH };
  }

  try {
    const profile = await prisma.user.update({
      where: { id: userId },
      data: { username },
      select: IDENTITY_SELECT,
    });
    return { ok: true, profile };
  } catch (error) {
    // Uniqueness is enforced by the database, so concurrent requests cannot both win.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return { ok: false, error: ERROR.USERNAME_TAKEN };
    }
    throw error;
  }
}
