import { LanguageCode } from '@game/client-core/constants';
import { useRoomsStore, useSnackbarStore } from '@game/client-core/store';
import { EVENTS } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
  LOADOUT,
} from '../../../../../test/arena-fixtures.js';
import { fakeSocket } from '../../../../../test/fake-socket.js';
import {
  GAME_RULES,
  type Player,
  type Room,
  SkillId,
} from '../../../shared/index.js';
import { SkillDetailProvider } from '../../components/SkillDetailProvider.js';
import { getArenaTranslations } from '../../i18n/index.js';

import Preparation from './index.js';

const { game: t } = getArenaTranslations(LanguageCode.EN);
const button = (name: string) => screen.getByRole('button', { name });
/** The card is the last match: equipped slots repeat the name above it. */
const clickSkill = (id: SkillId) =>
  fireEvent.click(screen.getAllByText(t.skillNames[id]).at(-1)!);
const lastAction = () =>
  (fakeSocket.sent(EVENTS.GAME_ACTION).at(-1) as { action: object } | undefined)
    ?.action;
const message = () => useSnackbarStore.getState().message;

/** Passes the stored room on, as the gameboard does. */
function Page() {
  const room = useRoomsStore(state => state.currentRoom) as unknown as Room;
  const isSpectator = room.spectators.some(({ id }) => id === fakeSocket.id);
  return <Preparation room={room} isSpectator={isSpectator} />;
}

function renderPage(room: Room): void {
  useRoomsStore.setState({ currentRoom: room });
  render(
    <SkillDetailProvider>
      <Page />
    </SkillDetailProvider>
  );
}

describe('preparation', () => {
  let me: Player;
  let room: Room;

  beforeEach(() => {
    me = createArenaPlayer('me', { ready: false });
    room = createArenaRoom([me, createArenaPlayer('ben')]);
  });

  it('sends a complete loadout', () => {
    renderPage(room);
    const ready = () => button(t.preparation.readyButton);

    LOADOUT.slice(0, -1).forEach(clickSkill);
    expect(ready()).toHaveProperty('disabled', true);
    clickSkill(LOADOUT.at(-1)!);
    fireEvent.click(ready());

    expect(lastAction()).toEqual({
      type: 'PLAYER_UPDATE',
      ready: true,
      skills: LOADOUT,
    });
    act(() => fakeSocket.acknowledge(EVENTS.GAME_ACTION, { ok: false }));
    expect(message()).toBe(t.preparation.failedToReady);
  });

  it('limits, removes and resets the selection', () => {
    renderPage(room);
    const [bleed, viper, knockback] = LOADOUT as [SkillId, SkillId, SkillId];

    [bleed, viper, knockback, SkillId.ignite].forEach(clickSkill);
    expect(screen.getByText('3/3')).toBeTruthy();
    clickSkill(viper);
    expect(screen.getByText('2/3')).toBeTruthy();
    fireEvent.click(button(t.preparation.resetButton));
    expect(screen.getByText('0/3')).toBeTruthy();
  });

  it('has no passive slots when the rule is zero', () => {
    room.rules[GAME_RULES.PASSIVE_SKILL_COUNT] = 0;
    renderPage(room);

    expect(screen.queryByText(t.preparation.passiveSkillsLabel)).toBeNull();
  });

  it('can be unlocked while waiting for others', () => {
    me.ready = true;
    room.players[1]!.ready = false;
    renderPage(room);

    fireEvent.click(button(t.preparation.resetButton));

    expect(lastAction()).toEqual({ type: 'PLAYER_UPDATE', ready: false });
  });

  it('shows spectators who is ready', () => {
    fakeSocket.id = 'eve';
    room.spectators = [{ id: 'eve', name: 'Eve' }];
    renderPage(room);

    expect(screen.getByText(t.preparation.readyStatus)).toBeTruthy();
    expect(screen.getByText(t.preparation.selectingStatus)).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: t.preparation.readyButton })
    ).toBeNull();
  });
});
