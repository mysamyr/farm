import { SessionExpiredError } from '@mysamyr/core';
import { expect, it, vi } from 'vitest';

import { auth, closeAuth, getSessionUserId } from './auth.service.js';

const { disconnect } = vi.hoisted(() => ({ disconnect: vi.fn() }));
vi.mock('../../services/db.js', () => ({
  prisma: { $disconnect: disconnect },
}));

type Session = Awaited<ReturnType<typeof auth.session.validate>>;

it('reads the session token from the cookies', async () => {
  const validate = vi
    .spyOn(auth.session, 'validate')
    .mockResolvedValue({ userId: 'user' } as Session);

  expect(await getSessionUserId('theme=dark; farm_session=abc')).toBe('user');
  expect(validate).toHaveBeenCalledWith('abc');
});

it.each([undefined, '', 'farm_session=', 'other_session=abc'])(
  'treats %j as signed out',
  async cookies => {
    const validate = vi.spyOn(auth.session, 'validate');

    expect(await getSessionUserId(cookies)).toBeNull();
    expect(validate).not.toHaveBeenCalled();
  }
);

it('treats an expired session as signed out, but reports failures', async () => {
  const validate = vi.spyOn(auth.session, 'validate');

  validate.mockRejectedValue(new SessionExpiredError());
  expect(await getSessionUserId('farm_session=abc')).toBeNull();

  validate.mockRejectedValue(new Error('database is down'));
  await expect(getSessionUserId('farm_session=abc')).rejects.toThrow(
    'database is down'
  );
});

it('disconnects from the database on shutdown', async () => {
  const close = vi.spyOn(auth, 'close').mockResolvedValue(undefined);

  await closeAuth();

  expect(close).toHaveBeenCalledOnce();
  expect(disconnect).toHaveBeenCalledOnce();
});
