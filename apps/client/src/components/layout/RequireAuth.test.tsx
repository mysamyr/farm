import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../bootstrap.js';
import * as authPages from '../../pages/Auth/index.js';
import {
  path,
  renderAt,
  resetApp,
  signIn,
  signOut,
} from '../../test/harness.js';

import { session } from '../../test/session.js';

import { RequireAuth } from './RequireAuth.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../test/session.js')).sessionHooks,
}));
// The forms belong to the auth package; only their placement is tested here.
vi.mock('@mysamyr/ui', () => ({
  useTranslation: () => ({
    t: {
      loading: 'Loading',
      passwordResetDescription: 'Password changed',
      accountCreatedDescription: 'Account created',
    },
  }),
  SignIn: () => 'Sign-in form',
  SignUp: () => 'Sign-up form',
  UserProfile: () => 'Profile form',
  VerifyEmail: () => 'Verify form',
  ForgotPassword: () => 'Forgot form',
  ResetPassword: ({ afterResetUrl }: { afterResetUrl: string }) =>
    `Reset form ${afterResetUrl}`,
  ConfirmEmailChange: () => 'Confirm form',
}));
beforeEach(resetApp);

describe('RequireAuth', () => {
  const open = () =>
    renderAt(
      '/farm',
      <Routes>
        <Route path="/sign-in" element={<authPages.SignInPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/:gameId" element={<p>Game</p>} />
        </Route>
      </Routes>
    );

  it('returns visitors to the game after they sign in', () => {
    signOut();
    const { rerender } = open();
    expect(path()).toBe('/sign-in');
    expect(screen.getByText('Sign-in form')).toBeTruthy();

    rerender(<></>);
    signIn();
    open();
    expect(path()).toBe('/farm');
    expect(screen.getByText('Game')).toBeTruthy();
  });

  it('waits for the session', () => {
    signOut();
    session.isLoaded = false;
    open();
    expect(screen.getByText('Loading')).toBeTruthy();
    expect(path()).toBe('/farm');
  });
});
