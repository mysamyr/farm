import { ERROR } from '@game/shared/constants';
import { beforeEach, expect, it, vi } from 'vitest';

import { getSessionUserId } from '../features/auth/index.js';
import { getPlayerIdentity } from '../features/profile/profile.service.js';
import type { AppSocket } from '../types/index.js';

import { authenticateSocket } from './auth.js';

vi.mock('../features/auth/index.js', () => ({ getSessionUserId: vi.fn() }));
vi.mock('../features/profile/profile.service.js', () => ({
  getPlayerIdentity: vi.fn(),
}));

async function authenticate(socket: object = {}) {
  const target = {
    id: 'socket',
    handshake: { headers: { cookie: 'farm_session=token' } },
    data: {},
    ...socket,
  } as unknown as AppSocket;
  const next = vi.fn<(error?: Error) => void>();
  await authenticateSocket(target, next);
  expect(next).toHaveBeenCalledOnce();
  return { data: target.data, error: next.mock.calls[0]![0]?.message };
}

beforeEach(() => {
  vi.mocked(getSessionUserId).mockResolvedValue('user');
  vi.mocked(getPlayerIdentity).mockResolvedValue({
    id: 'user',
    username: 'Anna',
  });
});

it('attaches the account to the socket', async () => {
  expect(await authenticate()).toEqual({
    error: undefined,
    data: { userId: 'user', player: { id: 'socket', name: 'Anna' } },
  });
  expect(getSessionUserId).toHaveBeenCalledWith('farm_session=token');
});

it('leaves the name empty until the user picks one', async () => {
  vi.mocked(getPlayerIdentity).mockResolvedValue({
    id: 'user',
    username: null,
  });

  expect((await authenticate()).data.player.name).toBe('');
});

it('rejects visitors and deleted accounts', async () => {
  vi.mocked(getPlayerIdentity).mockResolvedValue(null);
  expect((await authenticate()).error).toBe(ERROR.NOT_AUTHENTICATED);

  vi.mocked(getSessionUserId).mockResolvedValue(null);
  expect((await authenticate()).error).toBe(ERROR.NOT_AUTHENTICATED);
});

it('only recovers a connection for the same account', async () => {
  const recovered = (userId: string) =>
    authenticate({ recovered: true, data: { userId } });

  expect((await recovered('user')).error).toBeUndefined();
  expect((await recovered('someone')).error).toBe(ERROR.NOT_AUTHENTICATED);
});

it('hides the details of a storage failure', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.mocked(getSessionUserId).mockRejectedValue(new Error('db password'));

  expect((await authenticate()).error).toBe('Socket authentication failed');
});
