import type { ReactElement } from 'react';

import { LanguageCode } from '@game/client-core/constants';
import { useLanguage } from '@game/client-core/hooks';

import type { MatchRecord } from '../../types/index.js';

import styles from './MatchDetails.module.css';

type MatchDetailsProps = {
  match: MatchRecord;
  singlePlayer?: boolean;
};

export function MatchDetails({
  match,
  singlePlayer = false,
}: MatchDetailsProps): ReactElement {
  const { language, translation } = useLanguage();
  const statisticsT = translation.statistics;
  const locale = language === LanguageCode.UA ? 'uk-UA' : 'en-US';
  const playedAt = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(match.timestamp);

  return (
    <div className={styles.details}>
      <strong className={match.winner ? styles.win : styles.loss}>
        {match.winner ? statisticsT.win : statisticsT.loss}
      </strong>
      {!singlePlayer && match.autoWin ? (
        <span>{statisticsT.autoWin}</span>
      ) : null}
      <span>{playedAt}</span>
      {!singlePlayer && <span>{statisticsT.players(match.players)}</span>}
      {match.durationMs !== undefined ? (
        <span>{statisticsT.duration(match.durationMs)}</span>
      ) : null}
    </div>
  );
}
