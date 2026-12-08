import { type ReactNode, useCallback } from 'react';

import {
  SinglePlayerStatisticsContext,
  type ReportSinglePlayerResult,
  useLanguage,
  useSnackbar,
} from '@game/client-core/hooks';
import type { GameId } from '@game/shared/constants';

import { recordSinglePlayerMatch } from '../utils/statistics.js';

export function SinglePlayerStatistics({
  gameId,
  children,
}: {
  gameId: GameId;
  children: ReactNode;
}) {
  const { showSnackbar } = useSnackbar();
  const { translation } = useLanguage();
  const reportResult = useCallback<ReportSinglePlayerResult>(
    result => {
      const response = recordSinglePlayerMatch(gameId, result);
      if (!response.ok) {
        showSnackbar(translation.singlePlayer.statisticsFailed);
      }
      return response;
    },
    [gameId, showSnackbar, translation]
  );

  return (
    <SinglePlayerStatisticsContext value={reportResult}>
      {children}
    </SinglePlayerStatisticsContext>
  );
}
