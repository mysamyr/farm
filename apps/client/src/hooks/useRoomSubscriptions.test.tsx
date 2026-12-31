import { LanguageCode } from '@game/client-core/constants';
import { useLanguageStore, useRoomsStore } from '@game/client-core/store';
import {
  ERROR,
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import { useConnectionStore, useGamesStore } from '../store/index.js';
import {
  BEN,
  createRoom,
  currentRoom,
  enterRoom,
  FARM,
  ME,
  path,
  renderAt,
  resetApp,
  snackbar,
  t,
} from '../test/harness.js';

import { useRoomSubscriptions } from './useRoomSubscriptions.js';

function Subscriptions() {
  useRoomSubscriptions();
  return null;
}
const open = (route: string) => renderAt(route, <Subscriptions />);
const receive = (event: string, ...args: unknown[]) =>
  act(() => fakeSocket.receive(event, ...args));
const answerRejoin = (response: object) =>
  act(() => fakeSocket.acknowledge(EVENTS.ROOM_REJOIN, response));
const myRoom = (state: ROOM_STATES) =>
  createRoom({ state, players: [ME, BEN] });

beforeEach(resetApp);

describe('rejoining', () => {
  it.each([
    [ROOM_STATES.IDLE, '/farm'],
    [ROOM_STATES.RUNNING, '/farm/play'],
    [ROOM_STATES.FINISHED, '/farm/play'],
  ])('returns to a room that is %s', (state, destination) => {
    const room = myRoom(state);
    open('/');
    expect(useConnectionStore.getState().rejoinSettled).toBe(false);

    answerRejoin({ ok: true, room });

    expect(currentRoom()).toEqual(room);
    expect(path()).toBe(destination);
    expect(useConnectionStore.getState().rejoinSettled).toBe(true);
  });

  it.each([
    ['/farm/play', '/farm'],
    ['/farm', '/farm'],
    ['/', '/'],
  ])('goes from %s to %s without a room', (from, to) => {
    open(from);

    answerRejoin({ ok: false });

    expect(path()).toBe(to);
    expect(useConnectionStore.getState().rejoinSettled).toBe(true);
  });

  it('never interrupts a single-player game', () => {
    open('/shikaku/play/game?level=1');

    answerRejoin({ ok: true, room: myRoom(ROOM_STATES.RUNNING) });

    expect(path()).toBe('/shikaku/play/game');
  });

  it('waits for the catalog before navigating', () => {
    useGamesStore.setState({ games: [], loading: true });
    open('/');
    answerRejoin({ ok: true, room: myRoom(ROOM_STATES.RUNNING) });
    expect(path()).toBe('/');

    act(() => useGamesStore.getState().setGames([FARM]));

    expect(path()).toBe('/farm/play');
  });

  it('starts when the socket connects and stops on unmount', () => {
    fakeSocket.connected = false;
    const { unmount } = open('/');
    expect(fakeSocket.sent(EVENTS.ROOM_REJOIN)).toHaveLength(0);

    receive(EVENTS.CONNECT);
    expect(fakeSocket.sent(EVENTS.ROOM_REJOIN)).toHaveLength(1);

    unmount();
    answerRejoin({ ok: true, room: myRoom(ROOM_STATES.IDLE) });
    expect(currentRoom()).toBeNull();
    for (const event of Object.values(EVENTS)) {
      expect(fakeSocket.listenerCount(event), event).toBe(0);
    }
  });
});

describe('room updates', () => {
  it('keeps the list object when nothing changed', () => {
    open('/');
    receive(EVENTS.ROOMS_LIST, [createRoom()]);
    const { rooms } = useRoomsStore.getState();

    receive(EVENTS.ROOMS_LIST, [createRoom()]);

    expect(useRoomsStore.getState().rooms).toBe(rooms);
    expect(currentRoom()).toBeNull();
  });

  it('takes only spectators from the list during a game', () => {
    const room = enterRoom({ state: ROOM_STATES.RUNNING, name: 'Detailed' });
    const spectators = [{ id: 'eve', name: 'Eve' }];
    open('/farm/play');

    receive(EVENTS.ROOMS_LIST, [{ ...room, name: 'Listed', spectators }]);

    expect(currentRoom()).toEqual({ ...room, spectators });
  });

  it('returns to the lobby when a game is stopped', () => {
    open('/farm');
    receive(EVENTS.GAME_STARTED, { room: myRoom(ROOM_STATES.RUNNING) });
    expect(path()).toBe('/farm/play');

    receive(EVENTS.ROOMS_LIST, [myRoom(ROOM_STATES.IDLE)]);

    expect(path()).toBe('/farm');
    expect(currentRoom()?.state).toBe(ROOM_STATES.IDLE);
  });

  it('applies game states of the current room only', () => {
    const room = enterRoom({ state: ROOM_STATES.RUNNING });
    open('/farm/play');

    receive(EVENTS.GAME_STATE_UPDATE, { state: { ...room, id: 'other' } });
    expect(currentRoom()).toBe(room);
    receive(EVENTS.GAME_STATE_UPDATE, { state: { ...room, winner: 'me' } });
    expect(currentRoom()?.winner).toBe('me');
  });

  it('forgets a room that closed or is no longer listed', () => {
    open('/farm');
    enterRoom();
    receive(EVENTS.ROOM_CLOSED);
    expect(currentRoom()).toBeNull();

    enterRoom();
    receive(EVENTS.ROOMS_LIST, []);
    expect(currentRoom()).toBeNull();
  });

  it('sends spectators back when watching ends', () => {
    enterRoom({ game: GameId.arena, state: ROOM_STATES.RUNNING });
    open('/arena/play');

    receive(EVENTS.ROOM_SPECTATE_ENDED);

    expect(currentRoom()).toBeNull();
    expect(path()).toBe('/arena');
  });

  it('stores the online count', () => {
    open('/');
    receive(EVENTS.ONLINE_COUNT, 7);
    expect(useConnectionStore.getState().online).toBe(7);
  });
});

describe('messages', () => {
  const n = t.notifications;

  it.each([
    [NOTIFICATION_TYPES.PLAYER_JOINED, 'Ben', n.playerJoined('Ben')],
    [NOTIFICATION_TYPES.PLAYER_LEFT, 'Ben', n.playerLeft('Ben')],
    [NOTIFICATION_TYPES.CLOSE_ROOM, 'Ben', n.roomClosed('Ben')],
    [NOTIFICATION_TYPES.RETURN_TO_LOBBY, 'Ben', n.returnedToLobby('Ben')],
    [NOTIFICATION_TYPES.PLAYER_KICKED, 'Ben', n.playerKicked('Ben')],
    [NOTIFICATION_TYPES.PLAYER_KICKED, 'Anna', n.youWereKicked],
    [NOTIFICATION_TYPES.PLAYER_JOINED, 'Anna', ''],
    ['unknown', 'Ben', ''],
  ])('shows %s about %s', (type, data, message) => {
    open('/');
    receive(EVENTS.NOTIFICATION, { type, data });
    expect(snackbar()).toBe(message);
  });

  it('explains game errors', () => {
    open('/');
    receive(EVENTS.GAME_ERROR, { code: ERROR.CANNOT_START });
    expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
  });

  // Known bug: the listener keeps the translation from the first render.
  it.fails('uses the language selected later', () => {
    open('/');
    act(() => useLanguageStore.getState().setLanguage(LanguageCode.UA));

    receive(EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.PLAYER_JOINED,
      data: 'Ben',
    });

    const { notifications } = useLanguageStore.getState().translation;
    expect(snackbar()).toBe(notifications.playerJoined('Ben'));
  });
});
