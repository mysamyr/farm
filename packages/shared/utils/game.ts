type GameMode = { mode: 'multiplayer' | 'single-player' };

export function isMultiplayerGame<T extends GameMode>(
  game: T | null | undefined
): game is Extract<T, { mode: 'multiplayer' }> {
  return game?.mode === 'multiplayer';
}

export function isSinglePlayerGame<T extends GameMode>(
  game: T | null | undefined
): game is Extract<T, { mode: 'single-player' }> {
  return game?.mode === 'single-player';
}
