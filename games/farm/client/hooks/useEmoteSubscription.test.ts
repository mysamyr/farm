import { EVENTS } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';

import { useEmoteSubscription } from './useEmoteSubscription.js';

it('shows each emote until its animation ends', () => {
  const { result } = renderHook(() => useEmoteSubscription());
  const receive = (type: string, payload?: object) =>
    act(() => fakeSocket.receive(EVENTS.GAME_EFFECT, { type, payload }));

  receive('other', { emoteId: 'fire' });
  receive('emote_sent');
  expect(result.current.activeEmotes).toEqual([]);

  receive('emote_sent', { emoteId: 'fire' });
  receive('emote_sent', { emoteId: 'fire' });
  expect(result.current.activeEmotes).toHaveLength(2);

  act(() =>
    result.current.handleAnimationEnd(result.current.activeEmotes[0]!.key)
  );
  expect(result.current.activeEmotes).toHaveLength(1);
});
