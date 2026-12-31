import type { GameColor, Theme } from '@game/shared/constants';

export function applyAccentColor(color: GameColor): void {
  document.documentElement.setAttribute('data-accent', color);
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
}
