import { vi } from 'vitest';

/**
 * Auth state seen by the shell. Test files that render auth-aware code mock
 * `@mysamyr/react` with `sessionHooks`.
 */
export const session = {
  user: null as { id: string } | null,
  isLoaded: true,
  signOut: vi.fn<() => Promise<void>>(),
};

export const sessionHooks = {
  useUser: () => ({ user: session.user, isLoaded: session.isLoaded }),
  useAuth: () => ({
    isLoaded: session.isLoaded,
    isSignedIn: session.user !== null,
    signOut: session.signOut,
  }),
};
