import { expect, it } from 'vitest';

import type { AppSocket } from '../../types/index.js';

import { getIpAddress } from './connection.helper.js';

it('prefers the forwarded address', () => {
  const socket = (headers: object, address?: string) =>
    ({ handshake: { headers, address } }) as unknown as AppSocket;

  expect(getIpAddress(socket({ 'x-forwarded-for': '1.2.3.4' }, '::1'))).toBe(
    '1.2.3.4'
  );
  expect(getIpAddress(socket({}, '::1'))).toBe('::1');
  expect(getIpAddress(socket({}))).toBe('');
});
