import { useEffect } from 'react';

import { useSnackbar } from '@game/client-core/hooks';
import { useGamePlayRouter } from '@game/client-core/routing';

import type { Level } from '../types/index.js';
import { CUSTOM_LEVEL_ID_PREFIX } from '../utils/editor/custom-levels.js';
import { levels } from '../utils/game/levels.js';

import { useShikakuTranslation } from './useShikakuTranslation.js';

function routeId(level: Level): string {
  return level.id.startsWith(CUSTOM_LEVEL_ID_PREFIX)
    ? `c-${level.id.slice(CUSTOM_LEVEL_ID_PREFIX.length)}`
    : level.id;
}

function levelSearch(level?: Level): URLSearchParams | undefined {
  return level ? new URLSearchParams({ level: routeId(level) }) : undefined;
}

export function useGameboardRoute(
  customLevels: Level[],
  unlocked: Set<string>
) {
  const { pathname, route, search, getPath, navigate, replace, exitToHub } =
    useGamePlayRouter({ indexTrailingSlash: true });
  const { showSnackbar } = useSnackbar();
  const t = useShikakuTranslation();
  const id = new URLSearchParams(search).get('level');
  const customLevel = customLevels.find(level => routeId(level) === id);
  const editingLevel = route === 'editor' ? customLevel : undefined;
  const requestedLevel =
    route === 'game'
      ? (customLevel ?? levels.find(level => level.id === id))
      : undefined;
  const playableLevel =
    requestedLevel && (customLevel || unlocked.has(requestedLevel.id))
      ? requestedLevel
      : undefined;
  const activeRoute = playableLevel
    ? 'game'
    : route === 'editor' && (id === null || editingLevel)
      ? 'editor'
      : '';
  const invalidLevel =
    (route === 'game' && !playableLevel) ||
    (route === 'editor' && id !== null && !editingLevel);
  const activeLevel = playableLevel ?? editingLevel;
  const canonicalPath = getPath(activeRoute, levelSearch(activeLevel));

  useEffect(() => {
    if (invalidLevel) showSnackbar(t.invalidLevel);
    if (pathname + search !== canonicalPath) {
      replace(activeRoute, { search: levelSearch(activeLevel) });
    }
  }, [
    activeLevel,
    activeRoute,
    canonicalPath,
    invalidLevel,
    pathname,
    replace,
    search,
    showSnackbar,
    t.invalidLevel,
  ]);

  return {
    activeRoute,
    editingLevel,
    playableLevel,
    exitToHub,
    showLevels: () => navigate(''),
    openEditor: (level?: Level) =>
      navigate('editor', { search: levelSearch(level) }),
    playLevel: (level: Level) =>
      navigate('game', { search: levelSearch(level) }),
  };
}
