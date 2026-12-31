import { LanguageCode } from '@game/client-core/constants';
import { useRoomsStore, useSnackbarStore } from '@game/client-core/store';
import { EVENTS, ROOM_STATES } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
} from '../../../../../test/arena-fixtures.js';
import { fakeSocket } from '../../../../../test/fake-socket.js';
import {
  ActionTarget,
  EffectId,
  LogEffectKind,
  type Player,
  type Room,
  SkillId,
} from '../../../shared/index.js';
import { SkillDetailProvider } from '../../components/SkillDetailProvider.js';
import { getArenaTranslations } from '../../i18n/index.js';

import Fight from './index.js';

const { game: t } = getArenaTranslations(LanguageCode.EN);

const update = (room: Room) =>
  act(() => useRoomsStore.setState({ currentRoom: { ...room } }));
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
  return <Fight room={room} isSpectator={isSpectator} />;
}

function renderPage(room: Room): void {
  useRoomsStore.setState({ currentRoom: room });
  render(
    <SkillDetailProvider>
      <Page />
    </SkillDetailProvider>
  );
}

describe('fight', () => {
  let me: Player;
  let ben: Player;
  let cara: Player;
  let room: Room;

  beforeEach(() => {
    me = createArenaPlayer('me', { skills: [SkillId.viper_strike] });
    ben = createArenaPlayer('ben');
    cara = createArenaPlayer('cara');
    room = createArenaRoom([me, ben, cara]);
  });

  it('attacks the next opponent by default and the chosen one after', () => {
    renderPage(room);

    clickSkill(SkillId.attack);
    expect(lastAction()).toEqual({
      type: 'USE_SKILL',
      skill: SkillId.attack,
      target: 'ben',
    });

    fireEvent.click(screen.getByText(/Player cara/));
    clickSkill(SkillId.attack);
    expect(lastAction()).toMatchObject({ target: 'cara' });

    act(() => fakeSocket.acknowledge(EVENTS.GAME_ACTION, { ok: false }));
    expect(message()).toBe(t.fight.failedToUseSkill);
  });

  it('announces a knockout and moves the target on', () => {
    renderPage(room);
    ben.eliminated = true;
    update(room);

    expect(message()).toBe(
      t.fight.playerEliminated.replace('{name}', 'Player ben')
    );
    clickSkill(SkillId.attack);
    expect(lastAction()).toMatchObject({ target: 'cara' });
  });

  it('ignores skills on cooldown', () => {
    me.skills.at(-1)!.cooldown = 2;
    renderPage(room);

    clickSkill(SkillId.viper_strike);

    expect(lastAction()).toBeUndefined();
  });

  it('allows only a skip while stunned', () => {
    me.statuses.push({ type: EffectId.stun, value: 0, remainingDuration: 1 });
    renderPage(room);

    clickSkill(SkillId.attack);
    expect(lastAction()).toBeUndefined();
    clickSkill(SkillId.skip);
    expect(lastAction()).toMatchObject({ skill: SkillId.skip });
  });

  it.each<[string, () => void]>([
    ['on another player’s turn', () => (room.turn = 1)],
    ['after being eliminated', () => (me.eliminated = true)],
    ['after the match', () => (room.state = ROOM_STATES.FINISHED)],
  ])('ignores skills %s', (_name, change) => {
    change();
    renderPage(room);

    clickSkill(SkillId.attack);

    expect(lastAction()).toBeUndefined();
  });

  it('shows the details of a skill', () => {
    renderPage(room);

    fireEvent.click(
      screen.getAllByRole('button', { name: t.skillInfoLabel })[0]!
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(lastAction()).toBeUndefined();
  });

  it('plays the hit and heal effects of the last step', () => {
    room.steps = [
      {
        step: 1,
        playerId: 'ben',
        playerName: 'Player ben',
        skillId: SkillId.attack,
        targetId: 'me',
        effects: [
          {
            kind: LogEffectKind.damage,
            target: ActionTarget.opponent,
            value: 4,
            isCrit: true,
          },
          { kind: LogEffectKind.heal, target: ActionTarget.self, value: 2 },
        ],
      },
    ];
    renderPage(room);

    expect(screen.getByText('CRIT')).toBeTruthy();
    expect(screen.getAllByText('✚').length).toBeGreaterThan(0);
  });

  it('gives spectators no way to act', () => {
    fakeSocket.id = 'eve';
    room.spectators = [{ id: 'eve', name: 'Eve' }];
    room.winner = 'ben';
    renderPage(room);

    expect(screen.getByText(t.fight.winnerBadge)).toBeTruthy();
    expect(screen.queryByText(t.fight.yourSkillsLabel)).toBeNull();
  });
});
