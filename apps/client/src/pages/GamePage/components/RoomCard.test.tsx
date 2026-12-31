import { useModalStore, useRoomsStore } from '@game/client-core/store';
import { ERROR, EVENTS, GameId, ROOM_STATES } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import '../../../bootstrap.js';
import { RoomPasswordModal } from '../../../components/index.js';
import { gameRegistry } from '../../../games/registry.js';
import {
  BEN,
  createRoom,
  currentRoom,
  path,
  renderAt,
  resetApp,
  signIn,
  snackbar,
  t,
} from '../../../test/harness.js';

import RoomCard from './RoomCard.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../../test/session.js')).sessionHooks,
}));

beforeAll(async () => {
  for (const id of Object.values(GameId)) await gameRegistry.loadConfig(id);
});
beforeEach(resetApp);

const button = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const isDisabled = (name: string) =>
  (button(name) as HTMLButtonElement).disabled;
const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));
const REFUSED = { ok: false, error: ERROR.CANNOT_START };
/** The card of the listed room, kept in step with the store. */
function ListedRoom() {
  const room = useRoomsStore(state => state.rooms[0]);
  return room ? <RoomCard room={room} /> : null;
}
const { join, watch, full } = t.roomButton;
function list(overrides: Parameters<typeof createRoom>[0] = {}): void {
  useRoomsStore.setState({ rooms: [createRoom(overrides)] });
  renderAt('/farm', <ListedRoom />);
}

it('joins an open room', () => {
  list();
  expect(isDisabled(watch)).toBe(true);
  click(join);
  expect(fakeSocket.sent(EVENTS.ROOM_JOIN)).toEqual([{ roomId: 'room' }]);
  acknowledge(EVENTS.ROOM_JOIN, REFUSED);
  expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
});

it('asks for the password of a protected room', () => {
  list({ isProtected: true });
  expect(screen.getByLabelText(t.dashboard.protectedRoom)).toBeTruthy();
  click(join);
  expect(useModalStore.getState().modal).toMatchObject({
    component: RoomPasswordModal,
    props: { roomId: 'room', roomName: 'Barn' },
  });
  expect(fakeSocket.emit).not.toHaveBeenCalled();
});

it('watches a running game', () => {
  const room = createRoom({ state: ROOM_STATES.RUNNING });
  list(room);
  expect(isDisabled(join)).toBe(true);

  click(watch);
  acknowledge(EVENTS.ROOM_SPECTATE, REFUSED);
  expect(path()).toBe('/farm');
  acknowledge(EVENTS.ROOM_SPECTATE, { ok: true, room });
  expect(path()).toBe('/farm/play');
  expect(currentRoom()).toEqual(room);
});

it('blocks full rooms, kicked players and players without a name', () => {
  list({ players: Array(4).fill(BEN) as (typeof BEN)[] });
  expect(isDisabled(full)).toBe(true);
  act(() =>
    useRoomsStore.setState({ rooms: [createRoom({ blacklist: ['user'] })] })
  );
  expect(isDisabled(join)).toBe(true);
  expect(screen.getByTitle(t.errors.cannotJoinKicked)).toBeTruthy();
  act(() => {
    useRoomsStore.setState({ rooms: [createRoom()] });
    signIn(null);
  });
  expect(isDisabled(join)).toBe(true);
});
