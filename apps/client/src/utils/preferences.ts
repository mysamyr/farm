import { useLanguageStore } from '@game/client-core/store';
import { LanguageCode, Theme } from '@game/shared/constants';
import type { UserPreferences } from '@game/shared/types';

import { LOCAL_STORAGE_KEY } from '../constants/index.js';
import { useThemeStore } from '../store/index.js';

export type DocumentLanguage = 'en' | 'uk';

const DEFAULT_PREFERENCES: UserPreferences = {
  language: LanguageCode.EN,
  theme: Theme.LIGHT,
};

function isOneOf<T extends string>(
  values: Record<string, T>,
  value: unknown
): value is T {
  return Object.values<unknown>(values).includes(value);
}

/** BCP 47 tag for the page and the auth UI; the game code for Ukrainian is `ua`. */
export function toDocumentLanguage(language: LanguageCode): DocumentLanguage {
  return language === LanguageCode.UA ? 'uk' : 'en';
}

export function applyDocumentLanguage(language: LanguageCode): void {
  document.documentElement.lang = toDocumentLanguage(language);
}

/** Preferences a signed-out visitor chose on this device. */
export function readGuestPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(
      LOCAL_STORAGE_KEY.GUEST_PREFERENCES
    );
    const stored: unknown = raw ? JSON.parse(raw) : null;
    if (!stored || typeof stored !== 'object') return DEFAULT_PREFERENCES;
    const { language, theme } = stored as Record<string, unknown>;
    return {
      language: isOneOf(LanguageCode, language)
        ? language
        : DEFAULT_PREFERENCES.language,
      theme: isOneOf(Theme, theme) ? theme : DEFAULT_PREFERENCES.theme,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function writeGuestPreferences(preferences: UserPreferences): void {
  try {
    window.localStorage.setItem(
      LOCAL_STORAGE_KEY.GUEST_PREFERENCES,
      JSON.stringify(preferences)
    );
  } catch (error) {
    console.warn('Failed to store preferences', error);
  }
}

export function getActivePreferences(): UserPreferences {
  return {
    language: useLanguageStore.getState().language,
    theme: useThemeStore.getState().theme,
  };
}

export function setActivePreferences(
  preferences: Partial<UserPreferences>
): void {
  if (preferences.language) {
    useLanguageStore.getState().setLanguage(preferences.language);
  }
  if (preferences.theme) useThemeStore.getState().setTheme(preferences.theme);
}
