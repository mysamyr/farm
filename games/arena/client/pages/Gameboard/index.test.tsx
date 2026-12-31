import { LanguageCode } from '@game/client-core/constants';
import { useRoomsStore } from '@game/client-core/store';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
} from '../../../../../test/arena-fixtures.js';
import { type Room } from '../../../shared/index.js';
import { getArenaTranslations } from '../../i18n/index.js';

import Gameboard from './index.js';

const { game: t } = getArenaTranslations(LanguageCode.EN);

const update = (room: Room) =>
  act(() => useRoomsStore.setState({ currentRoom: { ...room } }));
const button = (name: string) => screen.getByRole('button', { name });

function renderBoard(room: Room): void {
  useRoomsStore.setState({ currentRoom: room });
  render(
    <MemoryRouter initialEntries={['/arena/play']}>
      <Routes>
        <Route path="/:gameId/play/*" element={<Gameboard />} />
      </Routes>
    </MemoryRouter>
  );
}

it('moves from preparation to the fight once everyone is ready', () => {
  const me = createArenaPlayer('me', { ready: false });
  const room = createArenaRoom([me, createArenaPlayer('ben')]);
  renderBoard(room);
  expect(button(t.preparation.readyButton)).toBeTruthy();

  me.ready = true;
  update(room);

  expect(screen.getByText(t.fight.yourSkillsLabel)).toBeTruthy();
});
