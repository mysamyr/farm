import { GameColor, GameId } from '@game/shared/constants';
import type { SinglePlayerGameMetadata } from '@game/shared/types';

export const GAME_METADATA = {
  mode: 'single-player',
  id: GameId.shikaku,
  name: 'Shikaku',
  emoji: '▦',
  color: GameColor.teal,
} satisfies SinglePlayerGameMetadata;
