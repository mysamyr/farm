import { ERROR } from '@game/shared/constants';

import type { Translation } from '../types/index.js';

export function resolveErrorMessage(
  error: string | ERROR | undefined,
  translation: Translation
): string {
  if (!error) return '';

  if (typeof error === 'string' && error in ERROR) {
    const enumValue = ERROR[error as keyof typeof ERROR];
    if (typeof enumValue === 'string') {
      return translation.errors[enumValue] || error;
    }
  }

  return error;
}
