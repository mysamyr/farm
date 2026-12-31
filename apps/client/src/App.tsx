import { type ReactNode, useCallback, useEffect } from 'react';

import { Button } from '@game/client-core/components';
import { LanguageCode } from '@game/client-core/constants';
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
import { AuthProvider } from '@mysamyr/react';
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
} from './components/index.js';
import { MainLayout } from './components/layout/MainLayout.js';
import { RequireAuth } from './components/layout/RequireAuth.js';
import { PATHS, getCatalogPath } from './constants/index.js';
import { GameContainer } from './games/index.js';
import {
  useActiveGame,
  useChatSubscriptions,
  useGameStatisticsRecorder,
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
import { applyAccentColor, applyTheme } from './utils/index.js';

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
  const { identity } = useIdentity();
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

  useGamesLoader();

  useIdentitySync();

  useRoomSubscriptions();

  useChatSubscriptions();

  useGameStatisticsRecorder();

  useUnloadWarning(isSinglePlayerGame(gameMetadata) ? null : currentRoom);

  useEffect(() => {
    applyAccentColor(accentColor);
  }, [accentColor]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (modal?.closeOnNavigate === false) {
      return;
    }
    requestCloseModal();
  }, [location.pathname, modal?.closeOnNavigate, requestCloseModal]);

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

  if (gamesLoading && games.length === 0) {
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
      locale={language === LanguageCode.UA ? 'uk' : 'en'}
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
