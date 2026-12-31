import { LOCAL_STORAGE_KEY } from '@game/client-core/constants';
import { useModalStore } from '@game/client-core/store';
import { ERROR, EVENTS, GameId } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import '../../../bootstrap.js';
import { CreateProtectedRoomModal } from '../../../components/index.js';
import { gameRegistry } from '../../../games/registry.js';
import {
  enterRoom,
  renderAt,
  resetApp,
  signIn,
  snackbar,
  t,
} from '../../../test/harness.js';

import ActionBar from './ActionBar.js';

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
const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));
const REFUSED = { ok: false, error: ERROR.CANNOT_START };
const open = () => renderAt('/farm', <ActionBar />);
const { createRoomBtn, createProtectedRoomBtn } = t.dashboard;

describe('creating a room', () => {
  it('sends a generated name', () => {
    open();
    click(createRoomBtn);

    expect(fakeSocket.sent(EVENTS.ROOM_CREATE)).toEqual([
      { game: GameId.farm, name: expect.any(String) as string },
    ]);
    acknowledge(EVENTS.ROOM_CREATE, REFUSED);
    expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
  });

  it('remembers the protected mode', () => {
    open();
    click(t.dashboard.createRoomOptions);
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: createProtectedRoomBtn })
    );
    click(createProtectedRoomBtn);

    expect(useModalStore.getState().modal?.component).toBe(
      CreateProtectedRoomModal
    );
    expect(localStorage.getItem(LOCAL_STORAGE_KEY.CREATE_ROOM_MODE)).toBe(
      'protected'
    );
  });

  it('needs a name and no current room', () => {
    signIn(null);
    open();
    click(createRoomBtn);
    expect(snackbar()).toBe(t.errors[ERROR.NO_USERNAME]);

    act(() => {
      signIn();
      enterRoom();
    });
    click(createRoomBtn);
    expect(snackbar()).toBe(t.errors[ERROR.ALREADY_IN_ROOM]);
    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });
});
