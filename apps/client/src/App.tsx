import { type ReactNode, useCallback, useEffect } from 'react';

import { Button } from '@game/client-core/components';
import {
  useIdentity,
  useLanguage,
  useModal,
  useRoom,
  useSnackbar,
} from '@game/client-core/hooks';
import { useModalStore } from '@game/client-core/store';
import { GameColor } from '@game/shared/constants';
import { isMultiplayerGame, isSinglePlayerGame } from '@game/shared/utils';
import { AuthProvider, useAuth, useUser } from '@mysamyr/react';
import { AuthNotifications } from '@mysamyr/ui';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import '@mysamyr/ui/styles.css';

import { GameSubscriptions } from './components/GameSubscriptions.js';
import {
  ChangeNameModal,
  ModalHost,
  RematchModal,
  Snackbar,
  StatisticsModal,
} from './components/index.js';
import { MainLayout } from './components/layout/MainLayout.js';
import { RequireAuth } from './components/layout/RequireAuth.js';
import { APP_TITLE, PATHS, getCatalogPath } from './constants/index.js';
import { GameContainer } from './games/index.js';
import {
  useActiveGame,
  useChatSubscriptions,
  useFavoritesLoader,
  useGames,
  useGamesLoader,
  useIdentitySync,
  useRoomSubscriptions,
  useTheme,
  useUnloadWarning,
  useUsername,
} from './hooks/index.js';
import {
  ConfirmEmailChangePage,
  ForgotPasswordPage,
  ProfilePage,
  ResetPasswordPage,
  SignInPage,
  SignUpPage,
  VerifyEmailPage,
} from './pages/Auth/index.js';
import CatalogPage from './pages/Catalog/index.js';
import GamePage from './pages/GamePage/index.js';
import { useProfileStore } from './store/index.js';
import {
  applyAccentColor,
  applyDocumentLanguage,
  applyTheme,
  toDocumentLanguage,
} from './utils/index.js';

function GamePlayPage() {
  const { activeGame } = useActiveGame();

  if (!activeGame) {
    return <Navigate to={getCatalogPath()} replace />;
  }

  return <GameContainer gameId={activeGame} />;
}

function AppContent() {
  const { modal, requestCloseModal, showModal } = useModal();
  const { open: snackbarOpen, message, closeSnackbar } = useSnackbar();
  const { currentRoom } = useRoom();
  const { activeGame } = useActiveGame();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { identity } = useIdentity();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const userId = useUser().user?.id;
  const profileSettled = useProfileStore(
    state => state.settledUserId !== null && state.settledUserId === userId
  );
  // Wait for the account preferences so signed-in users never see another appearance first.
  const preferencesReady = authLoaded && (!isSignedIn || profileSettled);
  const { isValid: hasUsername } = useUsername();
  const needsUsername = identity !== null && !hasUsername;
  const location = useLocation();
  const {
    games,
    loading: gamesLoading,
    error: gamesError,
    getGame,
  } = useGames();

  const gameMetadata = activeGame ? getGame(activeGame) : undefined;
  const accentColor = gameMetadata?.color ?? GameColor.purple;
  const documentTitle = gameMetadata
    ? `${gameMetadata.name} · ${APP_TITLE}`
    : APP_TITLE;

  useGamesLoader();

  useIdentitySync();

  useFavoritesLoader();

  useRoomSubscriptions();

  useChatSubscriptions();

  useUnloadWarning(isSinglePlayerGame(gameMetadata) ? null : currentRoom);

  useEffect(() => {
    applyAccentColor(accentColor);
  }, [accentColor]);

  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyDocumentLanguage(language);
  }, [language]);

  useEffect(() => {
    if (modal?.closeOnNavigate === false) {
      return;
    }
    requestCloseModal();
  }, [location.pathname, modal?.closeOnNavigate, requestCloseModal]);

  useEffect(() => {
    if (isSignedIn) return;
    const { modal: activeModal, closeModal } = useModalStore.getState();
    if (activeModal?.component === StatisticsModal) closeModal();
  }, [isSignedIn]);

  useEffect(() => {
    if (!needsUsername) {
      return;
    }
    showModal({ component: ChangeNameModal, closeOnNavigate: false });
    return () => {
      const { modal: activeModal, closeModal } = useModalStore.getState();
      if (activeModal?.component === ChangeNameModal) {
        closeModal();
      }
    };
  }, [needsUsername, showModal]);

  if (!preferencesReady || (gamesLoading && games.length === 0)) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
        }}
      >
        <p>Loading...</p>
      </div>
    );
  }

  if (gamesError && games.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          gap: '1rem',
        }}
      >
        <p>Failed to load games: {gamesError}</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  return (
    <>
      {activeGame && isMultiplayerGame(gameMetadata) && (
        <GameSubscriptions key={activeGame} gameId={activeGame} />
      )}
      {!isSinglePlayerGame(gameMetadata) && <RematchModal />}
      <Routes>
        <Route element={<MainLayout />}>
          <Route path={PATHS.CATALOG} element={<CatalogPage />} />
          <Route path={PATHS.SIGN_IN} element={<SignInPage />} />
          <Route path={PATHS.SIGN_UP} element={<SignUpPage />} />
          <Route path={PATHS.VERIFY_EMAIL} element={<VerifyEmailPage />} />
          <Route
            path={PATHS.FORGOT_PASSWORD}
            element={<ForgotPasswordPage />}
          />
          <Route path={PATHS.RESET_PASSWORD} element={<ResetPasswordPage />} />
          <Route
            path={PATHS.CONFIRM_EMAIL_CHANGE}
            element={<ConfirmEmailChangePage />}
          />
          <Route path={PATHS.PROFILE} element={<ProfilePage />} />
          <Route element={<RequireAuth />}>
            <Route path={PATHS.GAME_BOARD} element={<GamePlayPage />} />
            <Route path={PATHS.GAME} element={<GamePage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to={getCatalogPath()} replace />} />
      </Routes>

      {snackbarOpen && <Snackbar message={message} onClose={closeSnackbar} />}
      <ModalHost />
      <AuthNotifications />
    </>
  );
}

function AppAuthProvider({ children }: { children: ReactNode }) {
  const routerNavigate = useNavigate();
  const { language } = useLanguage();

  const navigate = useCallback(
    (url: string) => {
      void routerNavigate(url);
    },
    [routerNavigate]
  );

  return (
    <AuthProvider
      apiBaseUrl=""
      locale={toDocumentLanguage(language)}
      navigate={navigate}
    >
      {children}
    </AuthProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppAuthProvider>
        <AppContent />
      </AppAuthProvider>
    </BrowserRouter>
  );
}
