import { expect, it } from 'vitest';

import { LOCAL_STORAGE_KEY } from '../constants/index.js';

import { clearLegacyIdentity, readLegacyUsername } from './index.js';

it('reads and forgets the name chosen before accounts', () => {
  expect(readLegacyUsername()).toBe('');
  localStorage.setItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME, 'Old');
  localStorage.setItem(LOCAL_STORAGE_KEY.LEGACY_USER_ID, 'id');

  expect(readLegacyUsername()).toBe('Old');
  clearLegacyIdentity();
  expect(localStorage.getItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME)).toBeNull();
  expect(localStorage.getItem(LOCAL_STORAGE_KEY.LEGACY_USER_ID)).toBeNull();
});
