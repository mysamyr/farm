import { useModalStore } from '@game/client-core/store';
import { ERROR, EVENTS, GameId, ROOM_STATES } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import '../../../bootstrap.js';
import { gameRegistry } from '../../../games/registry.js';
import {
  enterRoom,
  ME,
  path,
  renderAt,
  resetApp,
  snackbar,
  t,
} from '../../../test/harness.js';

import ActiveRoom from './ActiveRoom.js';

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
const open = (route = '/farm') => renderAt(route, <ActiveRoom />);

describe('active room', () => {
  const { startGame, closeRoom, leaveRoom, kick, enter } = t.roomButton;
  const rules = () => {
    const config = gameRegistry.get(GameId.farm);
    return config.mode === 'multiplayer' ? config.rules : [];
  };

  it('lets the owner manage it', () => {
    enterRoom();
    open();

    click(startGame);
    expect(fakeSocket.sent(EVENTS.GAME_START)).toEqual([{ roomId: 'room' }]);
    acknowledge(EVENTS.GAME_START, REFUSED);
    expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);

    const rule = rules()[0]!;
    fireEvent.click(screen.getByLabelText(rule.label('en' as never)));
    expect(fakeSocket.sent(EVENTS.ROOM_UPDATE)).toEqual([
      { roomId: 'room', rules: { [rule.key]: true } },
    ]);

    expect(screen.getAllByRole('button', { name: kick })).toHaveLength(1);
    click(kick);
    expect(useModalStore.getState().open).toBe(true);
    click(closeRoom);
    expect(fakeSocket.sent(EVENTS.ROOM_LEAVE)).toHaveLength(1);
  });

  it('renames only to a new valid name', () => {
    enterRoom();
    open();
    const input = screen.getByRole('textbox', { name: t.dashboard.roomName });
    const rename = (value: string) => {
      fireEvent.change(input, { target: { value } });
      fireEvent.blur(input);
    };

    rename('ab');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe(t.errors.roomNameTooShort);
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    rename(' Barn ');
    expect(screen.getByRole('alert').textContent).toBe('');
    expect(fakeSocket.sent(EVENTS.ROOM_UPDATE)).toEqual([]);
    rename(' Mill ');
    expect(fakeSocket.sent(EVENTS.ROOM_UPDATE)).toEqual([
      { roomId: 'room', name: 'Mill' },
    ]);
  });

  it('cannot start with too few players or during a vote', () => {
    enterRoom({ players: [ME] });
    open();
    expect(isDisabled(startGame)).toBe(true);
    act(() => void enterRoom({ vote: { readyPlayerIds: [] } }));
    expect(isDisabled(startGame)).toBe(true);
  });

  it('shows guests the enabled rules only', () => {
    const [on, off] = rules();
    enterRoom({ ownerId: 'ben', rules: { [on!.key]: true } });
    open();

    expect(screen.getByTitle(on!.label('en' as never))).toBeTruthy();
    expect(screen.queryByTitle(off!.label('en' as never))).toBeNull();
    expect(screen.queryByRole('button', { name: startGame })).toBeNull();
    expect(screen.queryByRole('button', { name: kick })).toBeNull();
    expect(button(leaveRoom)).toBeTruthy();
  });

  it('sets number rules', () => {
    const config = gameRegistry.get(GameId.arena);
    const rule = (config.mode === 'multiplayer' ? config.rules : []).find(
      ({ type }) => type === 'number'
    )!;
    if (rule.type !== 'number') throw new Error('Expected a number rule');
    enterRoom({ game: GameId.arena, rules: { [rule.key]: rule.default } });
    open('/arena');

    fireEvent.change(screen.getByLabelText(rule.label('en' as never)), {
      target: { value: String(rule.max) },
    });

    expect(fakeSocket.sent(EVENTS.ROOM_UPDATE)).toEqual([
      { roomId: 'room', rules: { [rule.key]: rule.max } },
    ]);
  });

  it('returns to a running game', () => {
    enterRoom({ state: ROOM_STATES.RUNNING });
    open();
    click(enter);
    expect(path()).toBe('/farm/play');
  });
});
