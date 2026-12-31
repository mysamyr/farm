import { type ReactElement } from 'react';

import { LockIcon, Tooltip } from '@game/client-core/components';
import { useLanguage } from '@game/client-core/hooks';
import { classNames } from '@game/client-core/utils';
import type { GameMetadata } from '@game/shared/types';
import { isMultiplayerGame } from '@game/shared/utils';
import { useNavigate } from 'react-router-dom';

import { getGameEntryPath } from '../../../constants/index.js';
import { useGameAccess, useGameConfig } from '../../../hooks/index.js';

import styles from './GameCard.module.css';

type GameCardProps = {
  game: GameMetadata;
};

export default function GameCard({ game }: GameCardProps): ReactElement {
  const navigate = useNavigate();
  const { language, translation } = useLanguage();
  const isLocked = useGameAccess(game) === 'locked';
  const { config } = useGameConfig(game.id);

  const title = config ? config.title(language) : game.name;
  const description = config?.shortDescription(language) ?? '';
  const bannerUrl = config?.bannerUrl;

  const card = (
    <button
      type="button"
      className={classNames(styles.card, isLocked && styles.locked)}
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
