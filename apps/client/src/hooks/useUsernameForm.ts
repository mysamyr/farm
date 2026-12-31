import { useState } from 'react';

import { useLanguage } from '@game/client-core/hooks';
import { resolveErrorMessage } from '@game/client-core/utils';
import { VALIDATION } from '@game/shared/constants';

import {
  graphemeLength,
  isValidUsername,
  readLegacyUsername,
} from '../utils/index.js';

import { useUsername } from './useUsername.js';

/** Draft, validation and saving shared by every username form. */
export function useUsernameForm(): {
  draft: string;
  setDraft: (value: string) => void;
  error: string | null;
  saving: boolean;
  isValid: boolean;
  isChanged: boolean;
  /** Resolves to whether the name was saved. */
  save: () => Promise<boolean>;
} {
  const { translation } = useLanguage();
  const { username, setUsername } = useUsername();
  const [legacyUsername] = useState(readLegacyUsername);
  // `null` until edited, so the draft follows a name changed elsewhere.
  const [edited, setEdited] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const draft = edited ?? (username || legacyUsername);
  const isValid = isValidUsername(draft);
  const validationError = isValid
    ? null
    : graphemeLength(draft.trim()) < VALIDATION.USER_NAME.MIN_LENGTH
      ? translation.errors.userNameTooShort
      : translation.errors.userNameTooLong;

  function setDraft(value: string): void {
    setEdited(value);
    setSaveError(null);
  }

  async function save(): Promise<boolean> {
    if (saving || !isValid) return false;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await setUsername(draft);
      if (result.ok) {
        setEdited(null);
        return true;
      }
      setSaveError(resolveErrorMessage(result.error, translation));
    } catch (error) {
      console.warn('Failed to save username', error);
      setSaveError(translation.errors.usernameSaveFailed);
    } finally {
      setSaving(false);
    }
    return false;
  }

  return {
    draft,
    setDraft,
    error: validationError ?? saveError,
    saving,
    isValid,
    isChanged: draft.trim() !== username,
    save,
  };
}
