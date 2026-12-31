import { type ReactElement, type Ref } from 'react';

import { LockIcon, StarIcon, Tooltip } from '@game/client-core/components';
import { useLanguage } from '@game/client-core/hooks';
import { classNames } from '@game/client-core/utils';
import type { GameMetadata } from '@game/shared/types';
import { isMultiplayerGame } from '@game/shared/utils';
import { useNavigate } from 'react-router-dom';

import { getGameEntryPath } from '../../../constants/index.js';
import {
  useFavoriteGames,
  useGameAccess,
  useGameConfig,
} from '../../../hooks/index.js';

import styles from './GameCard.module.css';

type GameCardProps = {
  game: GameMetadata;
  favoriteButtonRef?: Ref<HTMLButtonElement>;
  /** Called after a save while the star had focus; the card is rendered in another section. */
  onFavoriteMoved?: () => void;
};

export default function GameCard({
  game,
  favoriteButtonRef,
  onFavoriteMoved,
}: GameCardProps): ReactElement {
  const navigate = useNavigate();
  const { language, translation } = useLanguage();
  const isLocked = useGameAccess(game) === 'locked';
  const { config } = useGameConfig(game.id);
  const { favoriteIds, pendingIds, isSignedIn, isLoaded, toggleFavorite } =
    useFavoriteGames();
  const isFavorite = favoriteIds.includes(game.id);

  const title = config ? config.title(language) : game.name;
  const description = config?.shortDescription(language) ?? '';
  const bannerUrl = config?.bannerUrl;
  const favoriteLabel = isFavorite
    ? translation.catalog.removeFavorite(title)
    : translation.catalog.addFavorite(title);

  async function handleFavoriteClick(button: HTMLButtonElement): Promise<void> {
    const hadFocus = document.activeElement === button;
    const saved = await toggleFavorite(game.id);
    if (
      saved && hadFocus &&
      (document.activeElement === button || document.activeElement === document.body)
    ) {
      onFavoriteMoved?.();
    }
  }

  const card = (
    <div className={styles.frame}>
      <button
        type="button"
        className={classNames(styles.card, isLocked && styles.locked)}
        aria-label={title}
        aria-disabled={isLocked || undefined}
        onClick={() => {
          if (isLocked) return;
          void navigate(getGameEntryPath(game));
        }}
      >
        <div className={styles.bannerWrap}>
          {bannerUrl ? (
            <img className={styles.banner} src={bannerUrl} alt="" />
          ) : (
            <div
              className={styles.bannerFallback}
              data-game-color={game.color}
              aria-hidden="true"
            />
          )}
        </div>
        {isLocked ? (
          <span
            className={styles.lock}
            role="img"
            aria-label={translation.catalog.registrationRequired}
          >
            <LockIcon />
          </span>
        ) : null}
        <div className={styles.body}>
          <h3 className={styles.title}>{title}</h3>
          {description ? (
            <p className={styles.description}>{description}</p>
          ) : null}
          <div className={styles.meta}>
            {isMultiplayerGame(game) && (
              <>
                <span>
                  {translation.catalog.playersRange(
                    game.minPlayers,
                    game.maxPlayers
                  )}
                </span>
              </>
            )}
          </div>
        </div>
      </button>
      {isSignedIn ? (
        <Tooltip content={favoriteLabel} className={styles.favoriteWrap}>
          <button
            ref={favoriteButtonRef}
            type="button"
            className={styles.favorite}
            aria-label={favoriteLabel}
            aria-pressed={isFavorite}
            disabled={!isLoaded || pendingIds.includes(game.id)}
            onClick={event => {
              void handleFavoriteClick(event.currentTarget);
            }}
          >
            <StarIcon filled={isFavorite} />
          </button>
        </Tooltip>
      ) : null}
    </div>
  );

  if (!isLocked) return card;

  return (
    <Tooltip
      as="div"
      trigger="hover-click"
      content={translation.catalog.registrationRequired}
      className={styles.lockedWrap}
      tooltipClassName={styles.tooltip}
    >
      {card}
    </Tooltip>
  );
}
