import { useContext, useEffect, useRef } from 'react';

import { useIdentity, useRoom } from '@game/client-core/hooks';
import {
  connectSocket,
  disconnectSocket,
  subscribeRejected,
} from '@game/client-core/socket';
import { AuthContext, useUser } from '@mysamyr/react';

import { fetchProfile } from '../api/profile.js';
import { useProfileStore } from '../store/index.js';
import {
  clearLegacyIdentity,
  getActivePreferences,
  setActivePreferences,
  writeGuestPreferences,
} from '../utils/index.js';

import { useConnection } from './useConnection.js';

const RETRY_DELAY_MS = 5000;

/**
 * Keeps the player identity and the socket in step with the auth session.
 * Should be called once at app initialization.
 */
export function useIdentitySync(): void {
  const { user } = useUser();
  const { identity, setIdentity } = useIdentity();
  const { setRooms, setCurrentRoom } = useRoom();
  const { setRejoinSettled } = useConnection();
  const mutateUser = useContext(AuthContext)?.mutateUser;
  const mutateUserRef = useRef(mutateUser);
  mutateUserRef.current = mutateUser;
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) {
      return;
    }

    const controller = new AbortController();
    let retryTimer: number | undefined;

    // Signs the user out locally if the session has ended; otherwise retries.
    const recheckSession = (retry: () => void): void => {
      mutateUserRef.current?.().catch((error: unknown) => {
        console.warn('Session check failed', error);
      });
      window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(retry, RETRY_DELAY_MS);
    };

    const loadProfile = async (): Promise<void> => {
      try {
        const profile = await fetchProfile(controller.signal);
        if (controller.signal.aborted) return;
        if (profile.id !== userId) {
          throw new Error('Profile belongs to another session');
        }
        setActivePreferences(profile);
        setIdentity({ id: profile.id, username: profile.username });
        useProfileStore.getState().setSettledUserId(userId);
        connectSocket();
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Failed to load profile', error);
        useProfileStore.getState().setSettledUserId(userId);
        recheckSession(() => void loadProfile());
      }
    };

    const unsubscribeRejected = subscribeRejected(() => {
      recheckSession(connectSocket);
    });
    void loadProfile();

    return () => {
      controller.abort();
      window.clearTimeout(retryTimer);
      unsubscribeRejected();
      disconnectSocket();
      setIdentity(null);
      useProfileStore.getState().setSettledUserId(null);
      // Signed-out visitors keep the appearance the account last used.
      writeGuestPreferences(getActivePreferences());
      setRooms([]);
      setCurrentRoom(null);
      setRejoinSettled(false);
    };
  }, [userId, setCurrentRoom, setIdentity, setRejoinSettled, setRooms]);

  const hasUsername = Boolean(identity?.username);
  useEffect(() => {
    if (hasUsername) {
      clearLegacyIdentity();
    }
  }, [hasUsername]);
}
