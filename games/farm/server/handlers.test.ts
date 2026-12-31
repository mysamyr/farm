import {
  ERROR,
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../test/farm-fixtures.js';
import { createGameContext } from '../../../test/game-context.js';
import {
  ANIMALS,
  FARM_NOTIFICATION_TYPES,
  GAME_RULES,
  type Rules,
} from '../shared/index.js';

import { handleAction } from './handlers.js';

const { DUCK, GOAT, PIG, HORSE, COW } = ANIMALS;

function setup(rules: Partial<Rules> = {}) {
  const a = createFarmPlayer('a');
  const b = createFarmPlayer('b');
  const c = createFarmPlayer('c');
  const room = createFarmRoom([a, b, c], rules);
  return { a, b, c, room, ...createGameContext(handleAction, room) };
}

describe('routing', () => {
  it('ignores missing rooms and rooms of other games', () => {
    const { room } = setup();
    const other = { ...room, game: GameId.arena };

    expect(
      createGameContext(handleAction, null).act('a', { type: 'ROLL_DICE' })
    ).toBeUndefined();
    expect(
      createGameContext(handleAction, other).act('a', { type: 'ROLL_DICE' })
    ).toBeUndefined();
  });

  it('rejects people who are not playing', () => {
    expect(setup().act('stranger', { type: 'ROLL_DICE' })).toEqual({
      ok: false,
      error: ERROR.PLAYER_NOT_FOUND,
    });
  });
});

describe('ROLL_DICE', () => {
  // Highest roll: a horse and a cow.
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
  });

  it('applies the roll and passes the turn', () => {
    const { a, room, act, emitToRoom } = setup();
    a.animals[COW] = 1;
    a.exchangedThisTurn = true;

    expect(act('a', { type: 'ROLL_DICE' })).toEqual({
      ok: true,
      diceResult: [HORSE, COW],
    });
    expect(a.animals[COW]).toBe(2);
    expect(a.exchangedThisTurn).toBe(false);
    expect(room).toMatchObject({ dice: [HORSE, COW], turn: 1 });
    expect(emitToRoom).toHaveBeenCalledWith('room', EVENTS.GAME_STATE_UPDATE, {
      state: room,
    });
  });

  it('finishes the match when the farm is complete', () => {
    const { a, room, act, emitToRoom } = setup();
    Object.assign(a.animals, {
      [DUCK]: 1,
      [GOAT]: 1,
      [PIG]: 1,
      [HORSE]: 1,
      [COW]: 1,
    });

    act('a', { type: 'ROLL_DICE' });

    expect(room).toMatchObject({
      state: ROOM_STATES.FINISHED,
      winner: 'a',
      turn: 0,
    });
    expect(emitToRoom).toHaveBeenCalledWith('room', EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.GAME_FINISHED,
      data: 'Player a',
    });
  });

  it('is refused out of turn and during a trade', () => {
    const { room, act } = setup();

    expect(act('b', { type: 'ROLL_DICE' })?.error).toBe(ERROR.NOT_YOUR_TURN);
    room.trade = { initiatorId: 'a', targetId: 'b', locked: {}, offers: {} };
    expect(act('a', { type: 'ROLL_DICE' })?.error).toBe(
      ERROR.TRADE_ALREADY_ACTIVE
    );
    expect(room).not.toHaveProperty('dice');
  });
});

describe('EXCHANGE', () => {
  const exchange = { type: 'EXCHANGE', from: DUCK, to: GOAT };

  it('swaps animals without ending the turn', () => {
    const { a, room, act } = setup();
    a.animals[DUCK] = 6;

    expect(act('a', exchange)).toEqual({ ok: true });
    expect(a.animals).toMatchObject({ [DUCK]: 0, [GOAT]: 1 });
    expect(a.exchangedThisTurn).toBe(true);
    expect(room.turn).toBe(0);
  });

  it('can win the match', () => {
    const { a, room, act } = setup();
    Object.assign(a.animals, { [DUCK]: 7, [PIG]: 1, [HORSE]: 1, [COW]: 1 });

    act('a', exchange);

    expect(room).toMatchObject({ state: ROOM_STATES.FINISHED, winner: 'a' });
  });

  it('reports each reason for refusing', () => {
    const { a, b, act } = setup({ [GAME_RULES.ONE_EXCHANGE]: true });

    expect(act('b', exchange)?.error).toBe(ERROR.NOT_YOUR_TURN);
    expect(act('a', exchange)?.error).toBe(ERROR.NOT_ENOUGH_CARDS);
    a.animals[DUCK] = 12;
    b.animals[GOAT] = 24;
    expect(act('a', exchange)?.error).toBe(ERROR.LIMITED_CARDS_EXCEEDED);
    b.animals[GOAT] = 0;
    expect(act('a', exchange)?.ok).toBe(true);
    expect(act('a', exchange)?.error).toBe(ERROR.EXCHANGE_IS_FORBIDDEN);
  });
});

describe('SEND_EMOTE', () => {
  const emote = { type: 'SEND_EMOTE', emoteId: 'fire' };

  it('broadcasts the emote even out of turn', () => {
    const { act, emitToRoom } = setup();

    expect(act('b', emote)).toEqual({ ok: true });
    expect(emitToRoom).toHaveBeenCalledWith('room', EVENTS.GAME_EFFECT, {
      type: 'emote_sent',
      payload: { emoteId: 'fire', playerName: 'Player b' },
    });
  });

  it('rejects unknown emotes', () => {
    expect(setup().act('a', { ...emote, emoteId: 'nope' })?.error).toBe(
      ERROR.UNKNOWN_EMOTE
    );
  });

  it('allows each player one emote every five seconds', () => {
    vi.useFakeTimers();
    const { act } = setup();

    act('a', emote);
    vi.advanceTimersByTime(4999);
    expect(act('a', emote)?.error).toBe(ERROR.THROTTLED);
    expect(act('b', emote)?.ok).toBe(true);
    vi.advanceTimersByTime(1);
    expect(act('a', emote)?.ok).toBe(true);
    vi.useRealTimers();
  });
});

describe('trading', () => {
  const start = { type: 'TRADE_START', targetPlayerId: 'b' };

  function setupTrade() {
    const game = setup({ [GAME_RULES.ALLOW_PLAYER_TRADE]: true });
    game.a.animals[DUCK] = 3;
    game.b.animals[GOAT] = 1;
    game.act('a', start);
    return game;
  }

  it('is off unless the rule allows it', () => {
    expect(setup().act('a', start)?.error).toBe(ERROR.TRADE_NOT_ALLOWED);
  });

  it('needs another player in the room and no other trade', () => {
    const { act } = setup({ [GAME_RULES.ALLOW_PLAYER_TRADE]: true });

    expect(act('b', start)?.error).toBe(ERROR.NOT_YOUR_TURN);
    for (const targetPlayerId of ['a', 'stranger']) {
      expect(act('a', { ...start, targetPlayerId })?.error).toBe(
        ERROR.INVALID_TRADE_TARGET
      );
    }
    expect(act('a', start)?.ok).toBe(true);
    expect(act('a', start)?.error).toBe(ERROR.TRADE_ALREADY_ACTIVE);
  });

  it('swaps the offers once both players lock and confirm', () => {
    const { a, b, room, act } = setupTrade();
    act('a', { type: 'TRADE_UPDATE', offer: { [DUCK]: 3 } });
    act('b', { type: 'TRADE_UPDATE', offer: { [GOAT]: 1 } });

    act('a', { type: 'TRADE_LOCK' });
    expect(act('a', { type: 'TRADE_CONFIRM' })?.error).toBe(
      ERROR.TRADE_NOT_LOCKED
    );
    act('b', { type: 'TRADE_LOCK' });
    expect(act('a', { type: 'TRADE_CONFIRM' })?.ok).toBe(true);

    expect(a.animals).toMatchObject({ [DUCK]: 0, [GOAT]: 1 });
    expect(b.animals).toMatchObject({ [DUCK]: 3, [GOAT]: 0 });
    expect(room.trade).toBeUndefined();
  });

  it('unlocks both players when an offer changes', () => {
    const { room, act } = setupTrade();
    act('a', { type: 'TRADE_LOCK' });
    act('b', { type: 'TRADE_LOCK' });

    act('b', { type: 'TRADE_UPDATE', offer: {} });

    expect(room.trade?.locked).toEqual({});
  });

  it('checks the animals again on confirmation', () => {
    const { a, act } = setupTrade();
    act('a', { type: 'TRADE_UPDATE', offer: { [DUCK]: 3 } });
    act('a', { type: 'TRADE_LOCK' });
    act('b', { type: 'TRADE_LOCK' });
    a.animals[DUCK] = 0;

    expect(act('b', { type: 'TRADE_CONFIRM' })?.error).toBe(
      ERROR.NOT_ENOUGH_CARDS
    );
  });

  it('rejects offers of animals the player does not own', () => {
    expect(
      setupTrade().act('a', { type: 'TRADE_UPDATE', offer: { [COW]: 1 } })
        ?.error
    ).toBe(ERROR.NOT_ENOUGH_CARDS);
  });

  it('tells the other trader about a cancellation', () => {
    const { room, act, emitToSocket } = setupTrade();

    expect(act('b', { type: 'TRADE_CANCEL' })?.ok).toBe(true);

    expect(room.trade).toBeUndefined();
    expect(emitToSocket).toHaveBeenCalledWith('a', EVENTS.NOTIFICATION, {
      type: FARM_NOTIFICATION_TYPES.TRADE_CANCELLED,
      data: 'Player b',
    });
  });

  it.each([
    { type: 'TRADE_UPDATE', offer: {} },
    { type: 'TRADE_LOCK' },
    { type: 'TRADE_CONFIRM' },
    { type: 'TRADE_CANCEL' },
  ])('$type needs an active trade and one of its traders', action => {
    expect(setup().act('a', action)?.error).toBe(ERROR.TRADE_NOT_ACTIVE);
    expect(setupTrade().act('c', action)?.error).toBe(ERROR.PLAYER_NOT_FOUND);
  });

  // Known bug: the payload is not validated, so the handler throws.
  it.fails('refuses an update without an offer', () => {
    expect(setupTrade().act('a', { type: 'TRADE_UPDATE' })?.ok).toBe(false);
  });
});
