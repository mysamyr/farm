import { type ReactElement, type ReactNode, useId, useState } from 'react';

import { Button } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';
import { useLanguage } from '@game/client-core/hooks';
import type { GameMetadata } from '@game/shared/types';

import styles from './GameSection.module.css';

const PREVIEW_COUNT = 2;

type GameSectionProps = {
  title: string;
  games: GameMetadata[];
  renderGame: (game: GameMetadata) => ReactNode;
};

export default function GameSection({
  title,
  games,
  renderGame,
}: GameSectionProps): ReactElement | null {
  const { translation } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const titleId = useId();
  const gridId = useId();

  if (games.length === 0) return null;

  const hiddenCount = games.length - PREVIEW_COUNT;
  const visibleGames = expanded ? games : games.slice(0, PREVIEW_COUNT);

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <div id={gridId} className={styles.grid}>
        {visibleGames.map(renderGame)}
      </div>
      {hiddenCount > 0 ? (
        <Button
          variant={ButtonVariant.SECONDARY}
          className={styles.toggle}
          aria-expanded={expanded}
          aria-controls={gridId}
          onClick={() => setExpanded(value => !value)}
        >
          {expanded
            ? translation.catalog.showLess
            : translation.catalog.showMore(hiddenCount)}
        </Button>
      ) : null}
    </section>
  );
}
