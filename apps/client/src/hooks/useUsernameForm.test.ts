import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { resetApp, signIn } from '../test/harness.js';

import { useUsernameForm } from './index.js';

beforeEach(resetApp);

it('follows a name changed elsewhere until edited', () => {
  const { result } = renderHook(() => useUsernameForm());
  expect(result.current).toMatchObject({ draft: 'Anna', isChanged: false });

  act(() => signIn('Bob'));
  expect(result.current).toMatchObject({ draft: 'Bob', isChanged: false });

  act(() => result.current.setDraft('Carl'));
  act(() => signIn('Dan'));
  expect(result.current).toMatchObject({ draft: 'Carl', isChanged: true });
});
