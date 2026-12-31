import { expect, it } from 'vitest';

import { createRoom } from '../test/harness.js';

import { getOwnerName } from './index.js';

it('names the owner of a room', () => {
  expect(getOwnerName(createRoom())).toBe('Ben');
  expect(getOwnerName(createRoom({ ownerId: 'gone' }))).toBe('Unknown');
});
