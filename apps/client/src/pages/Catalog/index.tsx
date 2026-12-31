import { type ReactElement } from 'react';

import { useLanguage } from '@game/client-core/hooks';
import type { GameMetadata } from '@game/shared/types';
import { isMultiplayerGame, isSinglePlayerGame } from '@game/shared/utils';

import { useGames } from '../../hooks/index.js';

import styles from './Catalog.module.css';
import GameCard from './components/GameCard.js';
import GameSection from './components/GameSection.js';

export default function CatalogPage(): ReactElement {
  const { games } = useGames();
  const { translation } = useLanguage();

  function renderGame(game: GameMetadata) {
    return <GameCard key={game.id} game={game} />;
  }

  return (
    <div className={styles.container}>
      {games.length === 0 ? (
        <p className={styles.empty}>{translation.catalog.empty}</p>
      ) : (
        <>
          <GameSection
            title={translation.catalog.multiplayerSection}
            games={games.filter(isMultiplayerGame)}
            renderGame={renderGame}
          />
          <GameSection
            title={translation.catalog.singlePlayerSection}
            games={games.filter(isSinglePlayerGame)}
            renderGame={renderGame}
          />
        </>
      )}
    </div>
  );
}
