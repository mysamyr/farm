import { LOCAL_STORAGE_KEY } from '../constants/index.js';

/** Name chosen before accounts existed; only used to prefill the name form. */
export function readLegacyUsername(): string {
  return window.localStorage.getItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME) ?? '';
}

export function clearLegacyIdentity(): void {
  window.localStorage.removeItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME);
  window.localStorage.removeItem(LOCAL_STORAGE_KEY.LEGACY_USER_ID);
}
