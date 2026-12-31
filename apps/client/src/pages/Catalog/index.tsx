import { type ReactElement, useRef } from 'react';

import { useLanguage } from '@game/client-core/hooks';
import type { GameMetadata } from '@game/shared/types';
import { isMultiplayerGame, isSinglePlayerGame } from '@game/shared/utils';

import { useFavoriteGames, useGames } from '../../hooks/index.js';

import styles from './Catalog.module.css';
import GameCard from './components/GameCard.js';
import GameSection from './components/GameSection.js';

export default function CatalogPage(): ReactElement {
  const { games } = useGames();
  const { translation } = useLanguage();
  const { favoriteIds } = useFavoriteGames();
  const containerRef = useRef<HTMLDivElement>(null);
  const favoriteButtons = useRef(new Map<string, HTMLButtonElement>());

  const favoriteGames = games.filter(game => favoriteIds.includes(game.id));
  const otherGames = games.filter(game => !favoriteIds.includes(game.id));

  // A toggled card moves to another section, so its star is remounted and loses focus.
  function renderGame(game: GameMetadata) {
    return (
      <GameCard
        key={game.id}
        game={game}
        favoriteButtonRef={element => {
          if (element) favoriteButtons.current.set(game.id, element);
          else favoriteButtons.current.delete(game.id);
        }}
        onFavoriteMoved={() => {
          window.requestAnimationFrame(() => {
            (favoriteButtons.current.get(game.id) ?? containerRef.current)?.focus();
          });
        }}
      />
    );
  }

  return (
    <div className={styles.container} ref={containerRef} tabIndex={-1}>
      {games.length === 0 ? (
        <p className={styles.empty}>{translation.catalog.empty}</p>
      ) : (
        <>
          <GameSection
            title={translation.catalog.favoritesSection}
            games={favoriteGames}
            renderGame={renderGame}
          />
          <GameSection
            title={translation.catalog.multiplayerSection}
            games={otherGames.filter(isMultiplayerGame)}
            renderGame={renderGame}
          />
          <GameSection
            title={translation.catalog.singlePlayerSection}
            games={otherGames.filter(isSinglePlayerGame)}
            renderGame={renderGame}
          />
        </>
      )}
    </div>
  );
}
