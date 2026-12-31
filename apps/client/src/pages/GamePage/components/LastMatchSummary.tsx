import { type ReactElement, useEffect, useState } from 'react';

import { useLanguage } from '@game/client-core/hooks';
import type { GameId } from '@game/shared/constants';
import type { MatchRecord } from '@game/shared/types';

import { getStatistics } from '../../../api/statistics.js';
import { MatchDetails } from '../../../components/ui/MatchDetails.js';

import styles from './LastMatchSummary.module.css';

type LastMatchSummaryProps = {
  gameId: GameId;
};

export default function LastMatchSummary({
  gameId,
}: LastMatchSummaryProps): ReactElement {
  const { translation } = useLanguage();
  const [lastMatch, setLastMatch] = useState<MatchRecord | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLastMatch(null);
    getStatistics({ gameId, limit: 1 }, controller.signal).then(
      ({ items }) => setLastMatch(items[0] ?? null),
      (error: unknown) => {
        if (!controller.signal.aborted) {
          console.warn('Failed to load last match', error);
        }
      }
    );
    return () => controller.abort();
  }, [gameId]);

  return (
    <details className={styles.container}>
      <summary className={styles.summary}>
        {translation.statistics.lastMatch}
      </summary>
      <div className={styles.content}>
        {lastMatch ? (
          <MatchDetails match={lastMatch} />
        ) : (
          <p>{translation.statistics.noMatches}</p>
        )}
      </div>
    </details>
  );
}
