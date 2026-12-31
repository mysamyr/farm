import type { SinglePlayerGameConfig } from '@game/client-core/types';

import { GAME_METADATA } from '../shared/index.js';

import ShikakuHelpModal from './components/ShikakuHelpModal.js';
import { getShikakuTranslations } from './i18n/index.js';
import { Gameboard } from './pages/Gameboard/index.js';

export const shikakuConfig: SinglePlayerGameConfig = {
  ...GAME_METADATA,
  bannerUrl: '/assets/banners/shikaku.jpeg',
  title: language => getShikakuTranslations(language).game.name,
  shortDescription: language =>
    getShikakuTranslations(language).game.shortDescription,
  GameboardPage: Gameboard,
  HelpModal: ShikakuHelpModal,
};
