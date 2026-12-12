import { type ReactElement, useEffect, useMemo, useState } from 'react';

import { Button } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';
import { useLanguage, useModal } from '@game/client-core/hooks';
import type { GameId } from '@game/shared/constants';
import { isSinglePlayerGame } from '@game/shared/utils';

import { useGameStatistics, useGames } from '../../hooks/index.js';
import { clearAllStatistics } from '../../utils/index.js';

import { MatchDetails } from '../ui/MatchDetails.js';

import styles from './StatisticsModal.module.css';

export default function StatisticsModal(): ReactElement {
  const { games } = useGames();
  const { closeModal } = useModal();
  const { translation } = useLanguage();
  const statisticsT = translation.statistics;
  const statisticsGames = useMemo(
    () => games.filter(game => !isSinglePlayerGame(game)),
    [games]
  );
  const [selectedGameId, setSelectedGameId] = useState<GameId | null>(
    statisticsGames[0]?.id ?? null
  );
  const [confirmingReset, setConfirmingReset] = useState(false);
  const matches = useGameStatistics(selectedGameId);

  useEffect(() => {
    const firstGame = statisticsGames[0];
    if (
      firstGame &&
      !statisticsGames.some(game => game.id === selectedGameId)
    ) {
      setSelectedGameId(firstGame.id);
    } else if (!firstGame && selectedGameId !== null) {
      setSelectedGameId(null);
    }
  }, [statisticsGames, selectedGameId]);

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>{statisticsT.title}</h2>

      {statisticsGames.length > 0 && (
        <>
          <label className={styles.label} htmlFor="statistics-game">
            {statisticsT.selectGame}
          </label>
          <select
            id="statistics-game"
            className={styles.select}
            value={selectedGameId ?? ''}
            onChange={event => {
              setSelectedGameId(event.target.value as GameId);
            }}
          >
            {statisticsGames.map(game => (
              <option key={game.id} value={game.id}>
                {game.emoji} {game.name}
              </option>
            ))}
          </select>
        </>
      )}

      <h3 className={styles.subtitle}>{statisticsT.recentMatches}</h3>
      {matches.length === 0 ? (
        <p className={styles.empty}>{statisticsT.noMatches}</p>
      ) : (
        <ol className={styles.matches}>
          {[...matches].reverse().map(match => (
            <li key={match.id} className={styles.match}>
              <MatchDetails match={match} />
            </li>
          ))}
        </ol>
      )}

      {confirmingReset ? (
        <section className={styles.confirmation} aria-live="polite">
          <h3>{statisticsT.resetConfirmTitle}</h3>
          <p>{statisticsT.resetConfirmMessage}</p>
          <div className={styles.actions}>
            <Button
              variant={ButtonVariant.SECONDARY}
              onClick={() => setConfirmingReset(false)}
            >
              {translation.cancel}
            </Button>
            <Button
              variant={ButtonVariant.DANGER}
              onClick={() => {
                clearAllStatistics();
                setConfirmingReset(false);
              }}
            >
              {statisticsT.resetConfirm}
            </Button>
          </div>
        </section>
      ) : (
        <div className={styles.actions}>
          <Button variant={ButtonVariant.SECONDARY} onClick={closeModal}>
            {translation.close}
          </Button>
          <Button
            variant={ButtonVariant.DANGER}
            className={styles.reset}
            disabled={!matches.length}
            onClick={() => setConfirmingReset(true)}
          >
            {statisticsT.reset}
          </Button>
        </div>
      )}
    </div>
  );
}
