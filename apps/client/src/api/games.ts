import type { GameMetadata } from '@game/shared/types';

export async function fetchGames(signal: AbortSignal): Promise<GameMetadata[]> {
  const response = await fetch('/api/games', { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch games: ${response.status}`);
  }
  return (await response.json()) as GameMetadata[];
}
