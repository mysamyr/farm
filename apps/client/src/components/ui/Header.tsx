import { type ReactElement, type ReactNode, useState } from 'react';

import {
  BurgerIcon,
  Button,
  ConfirmationModal,
  Dropdown,
  EyeIcon,
} from '@game/client-core/components';
import { ButtonVariant, LANGUAGES_CONFIG } from '@game/client-core/constants';
import {
  useIdentity,
  useLanguage,
  useModal,
  useRoom,
  useRoomRole,
  useSnackbar,
} from '@game/client-core/hooks';
import { emitEvent, getSocketId } from '@game/client-core/socket';
import { resolveErrorMessage } from '@game/client-core/utils';
import { EVENTS, ROOM_STATES } from '@game/shared/constants';
import { isMultiplayerGame } from '@game/shared/utils';
import { useAuth } from '@mysamyr/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import {
  APP_TITLE,
  getCatalogPath,
  isGameBoardPathname,
  PATHS,
  Theme,
} from '../../constants/index.js';
import {
  useActiveGame,
  useConnection,
  useGameConfig,
  usePreferenceControls,
  useTheme,
} from '../../hooks/index.js';
import SiteRulesModal from '../modals/SiteRulesModal.js';
import StatisticsModal from '../modals/StatisticsModal.js';

import styles from './Header.module.css';
import { Sidebar } from './Sidebar.js';

type HeaderProps = {
  additionalActions?: ReactNode;
};

export function Header({ additionalActions }: HeaderProps): ReactElement {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { online } = useConnection();
  const { showModal } = useModal();
  const { translation } = useLanguage();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn, signOut } = useAuth();
  const { identity } = useIdentity();
  const { activeGame, cleanupCurrentIdleRoom } = useActiveGame();
  const { currentRoom } = useRoom();
  const { isSpectator } = useRoomRole();
  const { showSnackbar } = useSnackbar();
  const { config: gameConfig } = useGameConfig(activeGame);
  const { changePreference, savingKeys } = usePreferenceControls();

  const headerT = translation.header;
  const inGameT = translation.inGame;
  const helpModal = activeGame ? gameConfig?.HelpModal : SiteRulesModal;
  const isOnPlayRoute = isGameBoardPathname(location.pathname);
  const isInRoom =
    isOnPlayRoute &&
    isMultiplayerGame(gameConfig) &&
    currentRoom?.game === activeGame;
  const isRunningGame = isInRoom && currentRoom?.state === ROOM_STATES.RUNNING;
  const spectatorCount = currentRoom?.spectators.length ?? 0;
  const isLightTheme = theme === Theme.LIGHT;
  const isRoomOwner = currentRoom?.ownerId === getSocketId();

  const languageItems = LANGUAGES_CONFIG.map(item => ({
    key: item.code,
    label: item.name,
    onSelect: () => changePreference('language', item.code),
  }));

  function closeSidebar() {
    setSidebarOpen(false);
  }

  function openSidebar() {
    setSidebarOpen(true);
  }

  function openHelp() {
    if (!helpModal) {
      return;
    }
    closeSidebar();
    showModal({ component: helpModal });
  }

  function openPage(path: string) {
    closeSidebar();
    void navigate(path);
  }

  async function handleSignOut() {
    closeSidebar();
    if (currentRoom) {
      // Leave now; otherwise the seat is held for the reconnect grace period.
      emitEvent(EVENTS.ROOM_LEAVE, { roomId: currentRoom.id });
    }
    void navigate(getCatalogPath());
    try {
      await signOut();
    } catch (error) {
      console.warn('Sign out failed', error);
      showSnackbar(translation.errors.signOutFailed);
    }
  }

  function openStatistics() {
    closeSidebar();
    showModal({ component: StatisticsModal });
  }

  function toggleTheme() {
    changePreference('theme', isLightTheme ? Theme.DARK : Theme.LIGHT);
  }

  function handleLeaveRoom() {
    if (!currentRoom) {
      return;
    }

    if (
      currentRoom.state === ROOM_STATES.RUNNING &&
      !window.confirm(headerT.leaveRoomConfirmation)
    ) {
      return;
    }

    const { id: roomId } = currentRoom;

    emitEvent(EVENTS.ROOM_LEAVE, { roomId }, res => {
      if (!res.ok) {
        showSnackbar(resolveErrorMessage(res.error, translation));
      }
    });
  }

  function handleReturnToLobby() {
    if (!currentRoom) {
      return;
    }
    const { id: roomId } = currentRoom;
    emitEvent(EVENTS.GAME_RETURN_TO_LOBBY, { roomId }, res => {
      if (!res.ok) {
        showSnackbar(resolveErrorMessage(res.error, translation));
      }
    });
  }

  function handleRematch() {
    if (!currentRoom) {
      return;
    }
    emitEvent(EVENTS.GAME_REMATCH, { roomId: currentRoom.id }, res => {
      if (!res.ok) {
        showSnackbar(resolveErrorMessage(res.error, translation));
      }
    });
  }

  function openReturnToLobbyConfirm() {
    closeSidebar();
    showModal({
      component: ConfirmationModal,
      props: {
        title: inGameT.lobbyConfirmTitle,
        message: inGameT.lobbyConfirmMessage,
        confirmLabel: inGameT.lobbyConfirmButton,
        cancelLabel: translation.cancel,
        onConfirm: handleReturnToLobby,
      },
    });
  }

  function renderExtraActions() {
    if (!isInRoom && !additionalActions) {
      return null;
    }

    const handleLeaveRoomClick = () => {
      closeSidebar();
      handleLeaveRoom();
    };

    return (
      <>
        {isRunningGame && !isSpectator && (
          <>
            <Button
              variant={ButtonVariant.SECONDARY}
              className={styles.sidebarControl}
              onClick={() => {
                closeSidebar();
                handleRematch();
              }}
            >
              {translation.postGame.rematch}
            </Button>
            {isRoomOwner && (
              <Button
                variant={ButtonVariant.SECONDARY}
                className={styles.sidebarControl}
                onClick={openReturnToLobbyConfirm}
              >
                {inGameT.lobby}
              </Button>
            )}
          </>
        )}
        {!isSpectator && additionalActions}
        {isInRoom && (
          <Button
            variant={
              isRunningGame ? ButtonVariant.DANGER : ButtonVariant.SECONDARY
            }
            className={styles.sidebarControl}
            onClick={handleLeaveRoomClick}
          >
            {translation.roomButton.leaveRoom}
          </Button>
        )}
      </>
    );
  }

  return (
    <header className={styles.container}>
      <div className={styles.left}>
        <Link
          to={getCatalogPath()}
          className={styles.logo}
          onClick={() => cleanupCurrentIdleRoom()}
        >
          {APP_TITLE}
        </Link>
        {identity && (
          <div className={styles.onlineIndicator}>
            <span className={styles.dot} />
            <span>{headerT.online(online)}</span>
            {isRunningGame && spectatorCount > 0 && (
              <span
                className={styles.spectatorCount}
                role="img"
                aria-label={headerT.spectators(spectatorCount)}
                title={headerT.spectators(spectatorCount)}
              >
                <EyeIcon />
                {spectatorCount}
              </span>
            )}
          </div>
        )}
      </div>

      <Button
        variant={ButtonVariant.ICON}
        title={headerT.openMenu}
        onClick={openSidebar}
      >
        <BurgerIcon />
      </Button>

      <Sidebar open={sidebarOpen} onOpen={openSidebar} onClose={closeSidebar}>
        <div className={styles.sidebarContent}>
          <div className={styles.sidebarSection}>
            {isLoaded && !isSignedIn && (
              <div className={styles.sidebarAuthRow}>
                <Button
                  variant={ButtonVariant.SECONDARY}
                  className={`${styles.sidebarAuth} ${styles.sidebarAuthButton}`}
                  onClick={() => openPage(PATHS.SIGN_IN)}
                >
                  {headerT.signIn}
                </Button>
                <Button
                  variant={ButtonVariant.SECONDARY}
                  className={`${styles.sidebarAuth} ${styles.sidebarAuthButton}`}
                  onClick={() => openPage(PATHS.SIGN_UP)}
                >
                  {headerT.signUp}
                </Button>
              </div>
            )}
            {isSignedIn && (
              <Button
                variant={ButtonVariant.SECONDARY}
                className={`${styles.sidebarAuth} ${styles.sidebarControl}`}
                onClick={() => openPage(PATHS.PROFILE)}
              >
                {headerT.profile}
              </Button>
            )}

            <Dropdown
              triggerVariant={ButtonVariant.SECONDARY}
              triggerTitle={headerT.changeLanguage}
              trigger={headerT.language}
              items={languageItems}
              align="left"
              triggerClassName={styles.sidebarControl}
              busy={savingKeys.has('language')}
            />

            <Button
              variant={ButtonVariant.SECONDARY}
              className={styles.sidebarControl}
              title={headerT.toggleTheme}
              aria-busy={savingKeys.has('theme')}
              onClick={toggleTheme}
            >
              {isLightTheme ? headerT.darkMode : headerT.lightMode}
            </Button>

            {isSignedIn && (
              <Button
                variant={ButtonVariant.SECONDARY}
                className={styles.sidebarControl}
                title={translation.statistics.navigationLabel}
                onClick={openStatistics}
              >
                {translation.statistics.navigationLabel}
              </Button>
            )}

            <Button
              variant={ButtonVariant.SECONDARY}
              className={styles.sidebarControl}
              title={headerT.showRules}
              onClick={openHelp}
              disabled={!helpModal}
            >
              {headerT.rules}
            </Button>

            {renderExtraActions()}

            {isSignedIn && (
              <Button
                variant={ButtonVariant.SECONDARY}
                className={`${styles.sidebarControl} ${styles.sidebarSignOut}`}
                onClick={() => void handleSignOut()}
                disabled={currentRoom?.state === ROOM_STATES.RUNNING}
              >
                {headerT.signOut}
              </Button>
            )}
          </div>
        </div>
      </Sidebar>
    </header>
  );
}
