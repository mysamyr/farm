import { useState } from 'react';

import { useSnackbar } from '@game/client-core/hooks';

import type { Level } from '../types/index.js';
import {
  loadCustomLevels,
  saveCustomLevels,
} from '../utils/editor/custom-levels.js';

import { useShikakuTranslation } from './useShikakuTranslation.js';

export function useCustomLevels({
  onSaved,
  confirm,
}: {
  onSaved: () => void;
  confirm: (
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void
  ) => void;
}) {
  const { showSnackbar } = useSnackbar();
  const t = useShikakuTranslation();
  const [customLevelData] = useState(() => {
    try {
      return { levels: loadCustomLevels(), unavailable: false };
    } catch (error) {
      console.error('Could not load custom levels.', error);
      return { levels: [] as Level[], unavailable: true };
    }
  });
  const [customLevels, setCustomLevels] = useState(customLevelData.levels);

  function saveLevel(level: Level, editingId: string | null): string | null {
    const next = customLevels.some(candidate => candidate.id === editingId)
      ? customLevels.map(candidate =>
          candidate.id === editingId ? level : candidate
        )
      : [...customLevels, level];
    try {
      saveCustomLevels(next);
    } catch (error) {
      console.error('Could not save custom levels.', error);
      showSnackbar(t.saveError);
      return t.saveError;
    }
    setCustomLevels(next);
    onSaved();
    return null;
  }

  function deleteLevel(level: Level) {
    confirm(t.deleteTitle, t.deleteMessage(level.name), t.delete, () => {
      const next = customLevels.filter(candidate => candidate.id !== level.id);
      try {
        saveCustomLevels(next);
        setCustomLevels(next);
      } catch (error) {
        console.error('Could not delete custom level.', error);
        showSnackbar(t.deleteError);
      }
    });
  }

  return {
    customLevels,
    customLevelsUnavailable: customLevelData.unavailable,
    saveLevel,
    deleteLevel,
  };
}
