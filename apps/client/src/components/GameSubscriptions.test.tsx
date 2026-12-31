import { GAME_WIN_EVENT } from '@game/client-core/constants';
import { EVENTS, GameId, NOTIFICATION_TYPES } from '@game/shared/constants';
import { act, render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import '../bootstrap.js';
import { gameRegistry } from '../games/registry.js';
import { enterRoom, resetApp } from '../test/harness.js';

import { GameSubscriptions } from './GameSubscriptions.js';

beforeEach(resetApp);

it('celebrates when the current user wins', async () => {
  const onWin = vi.fn();
  window.addEventListener(GAME_WIN_EVENT, onWin, { once: true });
  await gameRegistry.loadConfig(GameId.farm);
  enterRoom();
  render(<GameSubscriptions gameId={GameId.farm} />);

  act(() =>
    fakeSocket.receive(EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.GAME_FINISHED,
      data: 'Anna',
    })
  );

  expect(onWin).toHaveBeenCalledOnce();
});
