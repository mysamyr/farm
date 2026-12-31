import type { GameId } from '@game/shared/constants';
import type { StatisticsPage } from '@game/shared/types';

const URL = '/api/profile/statistics';

export async function getStatistics(
  query: { gameId?: GameId; page?: number; limit?: number },
  signal?: AbortSignal
): Promise<StatisticsPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const response = await fetch(`${URL}?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Failed to load statistics: ${response.status}`);
  }
  return (await response.json()) as StatisticsPage;
}

export async function clearStatistics(): Promise<void> {
  const response = await fetch(URL, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(`Failed to clear statistics: ${response.status}`);
  }
}
