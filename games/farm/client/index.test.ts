import { expect, it } from 'vitest';

import { GAME_RULES } from '../shared/index.js';

import { farmConfig } from './index.js';
it('offers every rule the server knows', () => {
  const rules = farmConfig.mode === 'multiplayer' ? farmConfig.rules : [];

  expect(rules.map(({ key }) => key).toSorted()).toEqual(
    Object.values(GAME_RULES).toSorted()
  );
});
