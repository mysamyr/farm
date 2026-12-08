import { createContext, useContext } from 'react';

export interface SinglePlayerResult {
  sessionId: string;
  winner: boolean;
  durationMs: number;
}

export type SinglePlayerResultResponse =
  | { ok: true; duplicate: boolean }
  | { ok: false; error: 'invalid-result' | 'storage-unavailable' };

export type ReportSinglePlayerResult = (
  result: SinglePlayerResult
) => SinglePlayerResultResponse;

export const SinglePlayerStatisticsContext =
  createContext<ReportSinglePlayerResult | null>(null);

export function useSinglePlayerStatistics(): ReportSinglePlayerResult {
  const reportResult = useContext(SinglePlayerStatisticsContext);
  if (!reportResult) {
    throw new Error('useSinglePlayerStatistics requires a single-player game');
  }
  return reportResult;
}
