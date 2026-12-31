import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FARM, resetApp, SHIKAKU, signOut } from '../test/harness.js';
import { session } from '../test/session.js';

import { useGameAccess } from './index.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../test/session.js')).sessionHooks,
}));

beforeEach(resetApp);

describe('useGameAccess', () => {
  const access = (game = FARM) =>
    renderHook(() => useGameAccess(game)).result.current;

  it('locks multiplayer games for signed-out visitors', () => {
    expect(access()).toBe('allowed');
    signOut();
    expect(access()).toBe('locked');
    expect(access(SHIKAKU)).toBe('allowed');
  });

  it('waits for the session and the profile', () => {
    signOut();
    session.isLoaded = false;
    expect(access()).toBe('pending');
    session.isLoaded = true;
    session.user = { id: 'user' };
    expect(access()).toBe('pending');
  });
});
