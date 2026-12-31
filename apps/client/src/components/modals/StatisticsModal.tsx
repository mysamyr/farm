import { type ReactElement, useEffect, useMemo, useState } from 'react';

import { Button } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';
import { useLanguage, useModal } from '@game/client-core/hooks';
import type { GameId } from '@game/shared/constants';
import type { MatchRecord } from '@game/shared/types';
import { isSinglePlayerGame } from '@game/shared/utils';

import { clearStatistics, getStatistics } from '../../api/statistics.js';
import { useGames } from '../../hooks/index.js';

import { MatchDetails } from '../ui/MatchDetails.js';

import styles from './StatisticsModal.module.css';

const PAGE_SIZE = 10;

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
  const [resetting, setResetting] = useState(false);
  const [page, setPage] = useState(1);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const pageCount = Math.ceil(total / PAGE_SIZE);

  useEffect(() => {
    setMatches([]);
    setTotal(0);
    if (!selectedGameId) return;
    const controller = new AbortController();
    getStatistics(
      { gameId: selectedGameId, page, limit: PAGE_SIZE },
      controller.signal
    ).then(
      result => {
        setMatches(result.items);
        setTotal(result.total);
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          console.warn('Failed to load match history', error);
        }
      }
    );
    return () => controller.abort();
  }, [selectedGameId, page]);

  const resetStatistics = async (): Promise<void> => {
    setResetting(true);
    try {
      await clearStatistics();
      setMatches([]);
      setTotal(0);
      setPage(1);
      setConfirmingReset(false);
    } catch (error) {
      console.warn('Failed to reset match history', error);
    } finally {
      setResetting(false);
    }
  };

  useEffect(() => {
    const firstGame = statisticsGames[0];
    if (
      firstGame &&
      !statisticsGames.some(game => game.id === selectedGameId)
    ) {
      setSelectedGameId(firstGame.id);
      setPage(1);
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
              setPage(1);
            }}
          >
            {statisticsGames.map(game => (
              <option key={game.id} value={game.id}>
                {game.name}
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
          {matches.map(match => (
            <li key={match.id} className={styles.match}>
              <MatchDetails match={match} />
            </li>
          ))}
        </ol>
      )}
      {pageCount > 1 && (
        <nav className={styles.pagination} aria-label={statisticsT.pages}>
          <Button
            variant={ButtonVariant.SECONDARY}
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {statisticsT.previousPage}
          </Button>
          <span>
            {page} / {pageCount}
          </span>
          <Button
            variant={ButtonVariant.SECONDARY}
            disabled={page >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            {statisticsT.nextPage}
          </Button>
        </nav>
      )}

      {confirmingReset ? (
        <section className={styles.confirmation} aria-live="polite">
          <h3>{statisticsT.resetConfirmTitle}</h3>
          <p>{statisticsT.resetConfirmMessage}</p>
          <div className={styles.actions}>
            <Button
              variant={ButtonVariant.SECONDARY}
              disabled={resetting}
              onClick={() => setConfirmingReset(false)}
            >
              {translation.cancel}
            </Button>
            <Button
              variant={ButtonVariant.DANGER}
              disabled={resetting}
              onClick={() => void resetStatistics()}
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
