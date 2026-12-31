import { ERROR, VALIDATION } from '@game/shared/constants';
import type { Profile } from '@game/shared/types';

import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../services/db.js';

export type UpdateUsernameResult =
  { ok: true; profile: Profile } | { ok: false; error: ERROR };

const PROFILE_SELECT = { id: true, username: true } as const;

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

export function getProfile(userId: string): Promise<Profile | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: PROFILE_SELECT,
  });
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
      select: PROFILE_SELECT,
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
