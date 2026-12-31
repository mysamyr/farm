import { useCallback } from 'react';

import { useIdentity } from '@game/client-core/hooks';

import { saveUsername, type SaveUsernameResult } from '../api/profile.js';
import { isValidUsername } from '../utils/index.js';

export function useUsername(): {
  username: string;
  isValid: boolean;
  setUsername: (name: string) => Promise<SaveUsernameResult>;
} {
  const { identity, setIdentity } = useIdentity();
  const username = identity?.username ?? '';

  const setUsername = useCallback(
    async (name: string) => {
      const result = await saveUsername(name.trim());
      if (result.ok) {
        setIdentity(result.profile);
      }
      return result;
    },
    [setIdentity]
  );

  return {
    username,
    isValid: isValidUsername(username),
    setUsername,
  };
}
