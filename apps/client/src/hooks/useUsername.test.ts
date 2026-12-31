import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { resetApp, signIn } from '../test/harness.js';

import { useUsername } from './index.js';

beforeEach(resetApp);

it('saves a trimmed username into the identity', async () => {
  signIn(null);
  const profile = { id: 'user', username: 'Bob' };
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValue(Response.json(profile));
  vi.stubGlobal('fetch', fetch);
  const { result } = renderHook(() => useUsername());
  expect(result.current).toMatchObject({ username: '', isValid: false });

  await act(() => result.current.setUsername(' Bob '));

  expect(fetch.mock.calls[0]![1]!.body).toBe('{"username":"Bob"}');
  expect(result.current).toMatchObject({ username: 'Bob', isValid: true });
});
