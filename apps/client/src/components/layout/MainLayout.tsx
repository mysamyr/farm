import { type ReactElement } from 'react';

import { useRoom } from '@game/client-core/hooks';
import { classNames } from '@game/client-core/utils';
import { isMultiplayerGame } from '@game/shared/utils';
import { Outlet } from 'react-router-dom';

import { useActiveGame, useGames } from '../../hooks/index.js';
import { ChatButton } from '../ui/ChatButton.js';
import { ChatPanel } from '../ui/ChatPanel.js';
import { Header } from '../ui/Header.js';

import styles from './MainLayout.module.css';

export function MainLayout(): ReactElement {
  const { currentRoom } = useRoom();
  const { activeGame } = useActiveGame();
  const { getGame } = useGames();
  const hasChat = Boolean(
    currentRoom &&
    currentRoom.game === activeGame &&
    isMultiplayerGame(getGame(currentRoom.game))
  );

  return (
    <div className={styles.shell}>
      <Header />
      <main className={classNames(styles.main, hasChat && styles.withChat)}>
        <Outlet />
      </main>
      {hasChat && (
        <>
          <ChatPanel />
          <ChatButton />
        </>
      )}
    </div>
  );
}
