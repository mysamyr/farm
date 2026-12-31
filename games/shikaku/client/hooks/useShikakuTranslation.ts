import { useLanguage } from '@game/client-core/hooks';

import {
  type ShikakuHelpTranslation,
  type ShikakuTranslation,
  getShikakuTranslations,
} from '../i18n/index.js';

export type * from '../i18n/index.js';

export function useShikakuTranslation(): ShikakuTranslation {
  const { language } = useLanguage();
  return getShikakuTranslations(language).game;
}

export function useShikakuHelpTranslation(): ShikakuHelpTranslation {
  const { language } = useLanguage();
  return getShikakuTranslations(language).help;
}
