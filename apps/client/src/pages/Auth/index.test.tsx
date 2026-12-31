import type { ReactNode } from 'react';

import { useIdentityStore } from '@game/client-core/store';
import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../bootstrap.js';
import {
  path,
  renderAt,
  resetApp,
  signIn,
  signOut,
} from '../../test/harness.js';
import { session } from '../../test/session.js';

import * as authPages from './index.js';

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
  UserProfile: ({ children }: { children?: ReactNode }) => (
    <>
      <p>Profile form</p>
      {children}
    </>
  ),
  VerifyEmail: () => 'Verify form',
  ForgotPassword: () => 'Forgot form',
  ResetPassword: ({ afterResetUrl }: { afterResetUrl: string }) =>
    `Reset form ${afterResetUrl}`,
  ConfirmEmailChange: () => 'Confirm form',
}));
vi.mock('./components/UsernameField.js', () => ({
  UsernameField: () => <p>Username form</p>,
}));
beforeEach(resetApp);

describe('auth pages', () => {
  const { SignInPage, SignUpPage, ProfilePage, ...linkPages } = authPages;

  it('sends signed-in users away from the forms', () => {
    renderAt('/sign-in', <SignInPage />);
    expect(path()).toBe('/');
    renderAt('/sign-up', <SignUpPage />);
    expect(path()).toBe('/');
  });

  it('confirms finished steps on the sign-in page', () => {
    signOut();
    renderAt('/sign-in?password_reset=true', <SignInPage />);
    expect(screen.getByRole('status').textContent).toBe('Password changed');
  });

  it('protects the profile', () => {
    const { unmount } = renderAt('/profile', <ProfilePage />);
    expect(screen.getByText('Profile form')).toBeTruthy();
    unmount();

    signOut();
    renderAt('/profile', <ProfilePage />);
    expect(path()).toBe('/sign-in');
  });

  it('adds the username to the profile once the identity is loaded', () => {
    useIdentityStore.setState({ identity: null });
    renderAt('/profile', <ProfilePage />);
    expect(screen.getByText('Profile form')).toBeTruthy();
    expect(screen.queryByText('Username form')).toBeNull();

    act(() => signIn());
    expect(screen.getByText('Username form')).toBeTruthy();
  });

  it('opens the pages linked from emails', () => {
    for (const Page of Object.values(linkPages)) renderAt('/', <Page />);

    for (const form of ['Verify', 'Forgot', 'Confirm']) {
      expect(screen.getByText(`${form} form`)).toBeTruthy();
    }
    expect(
      screen.getByText('Reset form /sign-in?password_reset=true')
    ).toBeTruthy();
  });

  it('waits for the session', () => {
    signOut();
    session.isLoaded = false;
    renderAt('/', <SignInPage />);
    renderAt('/', <SignUpPage />);
    renderAt('/', <ProfilePage />);
    expect(screen.getAllByText('Loading')).toHaveLength(3);
  });
});
