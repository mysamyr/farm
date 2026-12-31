import { useCallback, useEffect, useRef, useState } from 'react';

import { useIdentity, useLanguage, useSnackbar } from '@game/client-core/hooks';
import type { UserPreferences } from '@game/shared/types';
import { useAuth, useUser } from '@mysamyr/react';

import { savePreferences } from '../api/profile.js';
import {
  getActivePreferences,
  setActivePreferences,
  writeGuestPreferences,
} from '../utils/index.js';

type PreferenceKey = keyof UserPreferences;

type SaveQueue = {
  controller: AbortController;
  /** Value to restore if saving fails. */
  confirmed: UserPreferences[PreferenceKey];
  /** Latest choice that still has to be sent after the request in flight. */
  next: UserPreferences[PreferenceKey] | null;
};

type PreferenceControls = {
  changePreference: <K extends PreferenceKey>(
    key: K,
    value: UserPreferences[K]
  ) => void;
  savingKeys: ReadonlySet<PreferenceKey>;
};

/**
 * Applies preference changes immediately. Signed-in changes are saved to the
 * account one request per key at a time; the newest choice wins, and a failed
 * save restores the last confirmed value. Visitors keep them on this device.
 */
export function usePreferenceControls(): PreferenceControls {
  const { isLoaded, isSignedIn } = useAuth();
  const userId = useUser().user?.id;
  const { identity } = useIdentity();
  const { translation } = useLanguage();
  const { showSnackbar } = useSnackbar();
  const queues = useRef(new Map<PreferenceKey, SaveQueue>());
  const [savingKeys, setSavingKeys] = useState<ReadonlySet<PreferenceKey>>(
    () => new Set()
  );
  const failureMessage = translation.errors.savePreferencesFailed;
  const isGuest = isLoaded && !isSignedIn;
  const canSave = Boolean(userId) && identity?.id === userId;

  useEffect(() => {
    const pending = queues.current;
    return () => {
      for (const queue of pending.values()) queue.controller.abort();
      pending.clear();
      setSavingKeys(new Set());
    };
  }, [userId]);

  const setSaving = useCallback((key: PreferenceKey, saving: boolean) => {
    setSavingKeys(current => {
      const next = new Set(current);
      if (saving) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const send = useCallback(
    async (key: PreferenceKey, value: UserPreferences[PreferenceKey]) => {
      const queue = queues.current.get(key);
      if (!queue) return;
      const { signal } = queue.controller;
      try {
        await savePreferences({ [key]: value }, signal);
      } catch (error) {
        if (signal.aborted) return;
        console.warn('Failed to save preference', error);
        queues.current.delete(key);
        setSaving(key, false);
        setActivePreferences({ [key]: queue.confirmed });
        showSnackbar(failureMessage);
        return;
      }
      if (signal.aborted) return;
      queue.confirmed = value;
      const next = queue.next;
      queue.next = null;
      if (next !== null && next !== value) {
        void send(key, next);
        return;
      }
      queues.current.delete(key);
      setSaving(key, false);
    },
    [failureMessage, setSaving, showSnackbar]
  );

  const changePreference = useCallback(
    <K extends PreferenceKey>(key: K, value: UserPreferences[K]) => {
      const current = getActivePreferences();
      if (current[key] === value) return;

      if (isGuest) {
        setActivePreferences({ [key]: value });
        writeGuestPreferences({ ...current, [key]: value });
        return;
      }
      if (!canSave) {
        showSnackbar(failureMessage);
        return;
      }

      setActivePreferences({ [key]: value });
      const queue = queues.current.get(key);
      if (queue) {
        queue.next = value;
        return;
      }
      queues.current.set(key, {
        controller: new AbortController(),
        confirmed: current[key],
        next: null,
      });
      setSaving(key, true);
      void send(key, value);
    },
    [canSave, failureMessage, isGuest, send, setSaving, showSnackbar]
  );

  return { changePreference, savingKeys };
}
