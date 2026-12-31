import { type ReactElement, type ReactNode } from 'react';

import { useIdentity } from '@game/client-core/hooks';
import { useUser } from '@mysamyr/react';
import {
  ConfirmEmailChange,
  ForgotPassword,
  ResetPassword,
  SignIn,
  SignUp,
  UserProfile,
  useTranslation,
  VerifyEmail,
} from '@mysamyr/ui';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';

import { getCatalogPath, PATHS } from '../../constants/index.js';

import styles from './Auth.module.css';
import { UsernameField } from './components/UsernameField.js';

function AuthLayout({ children }: { children: ReactNode }): ReactElement {
  return <div className={styles.container}>{children}</div>;
}

export function SignInPage(): ReactElement {
  const { t } = useTranslation();
  const { user, isLoaded } = useUser();
  const [searchParams] = useSearchParams();
  const state = useLocation().state as { from?: string } | null;

  if (!isLoaded) return <p>{t.loading}</p>;
  if (user) return <Navigate to={state?.from ?? getCatalogPath()} replace />;

  return (
    <AuthLayout>
      {searchParams.get('password_reset') === 'true' && (
        <p role="status">{t.passwordResetDescription}</p>
      )}
      {searchParams.get('email_verified') === 'true' && (
        <p role="status">{t.accountCreatedDescription}</p>
      )}
      <SignIn />
    </AuthLayout>
  );
}

export function SignUpPage(): ReactElement {
  const { t } = useTranslation();
  const { user, isLoaded } = useUser();

  if (!isLoaded) return <p>{t.loading}</p>;
  if (user) return <Navigate to={getCatalogPath()} replace />;

  return (
    <AuthLayout>
      <SignUp />
    </AuthLayout>
  );
}

export function VerifyEmailPage(): ReactElement {
  return (
    <AuthLayout>
      <VerifyEmail />
    </AuthLayout>
  );
}

export function ForgotPasswordPage(): ReactElement {
  return (
    <AuthLayout>
      <ForgotPassword />
    </AuthLayout>
  );
}

export function ResetPasswordPage(): ReactElement {
  return (
    <AuthLayout>
      <ResetPassword afterResetUrl={`${PATHS.SIGN_IN}?password_reset=true`} />
    </AuthLayout>
  );
}

export function ConfirmEmailChangePage(): ReactElement {
  return (
    <AuthLayout>
      <ConfirmEmailChange />
    </AuthLayout>
  );
}

export function ProfilePage(): ReactElement {
  const { t } = useTranslation();
  const { user, isLoaded } = useUser();
  const { identity } = useIdentity();

  if (!isLoaded) return <p>{t.loading}</p>;
  if (!user) {
    return (
      <Navigate to={PATHS.SIGN_IN} replace state={{ from: PATHS.PROFILE }} />
    );
  }

  return (
    <div className={styles.profile}>
      <UserProfile className={styles.profileCard}>
        {identity && <UsernameField />}
      </UserProfile>
    </div>
  );
}
