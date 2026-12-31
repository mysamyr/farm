import { GameId, ROOM_STATES } from '@game/shared/constants';

import {
  ANIMALS,
  GAME_RULES,
  type Player,
  type Room,
  type Rules,
} from '../games/farm/shared/index.js';

export function createFarmPlayer(
  id: string,
  animals: Partial<Player['animals']> = {}
): Player {
  return {
    id,
    name: `Player ${id}`,
    exchangedThisTurn: false,
    animals: {
      [ANIMALS.DUCK]: 0,
      [ANIMALS.GOAT]: 0,
      [ANIMALS.PIG]: 0,
      [ANIMALS.HORSE]: 0,
      [ANIMALS.COW]: 0,
      [ANIMALS.SMALL_DOG]: 0,
      [ANIMALS.BIG_DOG]: 0,
      ...animals,
    },
  };
}

/** A running room where players take turns in the given order. */
export function createFarmRoom(
  players: Player[],
  rules: Partial<Rules> = {}
): Room {
  return {
    id: 'room',
    name: 'Room',
    ownerId: players[0]?.id ?? '',
    game: GameId.farm,
    state: ROOM_STATES.RUNNING,
    players,
    spectators: [],
    blacklist: [],
    isProtected: false,
    rules: {
      [GAME_RULES.EXTRA_DUCK]: false,
      [GAME_RULES.ONE_EXCHANGE]: false,
      [GAME_RULES.UNLIMITED_CARDS]: false,
      [GAME_RULES.ALLOW_PLAYER_TRADE]: false,
      ...rules,
    },
    order: players.map(player => player.id),
    turn: 0,
  };
}
