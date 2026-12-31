import { GameId, ROOM_STATES } from '@game/shared/constants';

import {
  BASE_SKILLS,
  GAME_RULES,
  getStatusesFromSkills,
  type Player,
  type Room,
  SkillId,
  type StatusEffect,
} from '../games/arena/shared/index.js';

export const LOADOUT: SkillId[] = [
  SkillId.bleed_strike,
  SkillId.viper_strike,
  SkillId.knockback,
  SkillId.heal,
  SkillId.strong,
  SkillId.plating,
];

type PlayerOptions = Partial<Omit<Player, 'id' | 'skills' | 'statuses'>> & {
  /** Skills that are ready to use, in addition to the base skills. */
  skills?: SkillId[];
  passives?: SkillId[];
  statuses?: StatusEffect[];
};

export function createArenaPlayer(
  id: string,
  { skills = [], passives = [], statuses = [], ...rest }: PlayerOptions = {}
): Player {
  const player: Player = {
    id,
    name: `Player ${id}`,
    hp: 100,
    statuses: [],
    skills: [...BASE_SKILLS, ...skills].map(skill => ({
      id: skill,
      cooldown: 0,
    })),
    loadout: [...skills, ...passives],
    ready: true,
    eliminated: false,
    ...rest,
  };
  player.statuses = [...getStatusesFromSkills(passives, player), ...statuses];
  return player;
}

/** A running room where players take turns in the given order. */
export function createArenaRoom(players: Player[]): Room {
  return {
    id: 'room',
    name: 'Room',
    ownerId: players[0]?.id ?? '',
    game: GameId.arena,
    state: ROOM_STATES.RUNNING,
    players,
    spectators: [],
    blacklist: [],
    isProtected: false,
    rules: {
      [GAME_RULES.ZERO_COOLDOWN]: false,
      [GAME_RULES.PASSIVE_SKILL_COUNT]: 2,
    },
    order: players.map(player => player.id),
    turn: 0,
    steps: [],
  };
}
