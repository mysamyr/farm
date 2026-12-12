import type { SinglePlayerGameConfig } from '@game/client-core/types';

import { GAME_METADATA } from '../shared/index.js';

import { App } from './App.js';
import { ShikakuHelpModal } from './features/dialogs/GameDialogs.js';
import { getShikakuTranslation } from './i18n/index.js';

export const shikakuConfig: SinglePlayerGameConfig = {
  ...GAME_METADATA,
  bannerUrl: '/assets/banners/shikaku.jpeg',
  title: language => getShikakuTranslation(language).name,
  shortDescription: language => getShikakuTranslation(language).description,
  GameboardPage: App,
  HelpModal: ShikakuHelpModal,
};
