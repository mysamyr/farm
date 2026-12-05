const SAFE_ROUTE_SEGMENT = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;

function validatePathSegment(segment: string, label: string): string {
  if (!SAFE_ROUTE_SEGMENT.test(segment)) {
    throw new Error(`${label} must contain only URL-safe path segments`);
  }
  return segment;
}

export function normalizeGamePlayRoute(route: string): string {
  if (route === '') {
    return route;
  }

  if (
    route.startsWith('/') ||
    route.startsWith('\\') ||
    route.includes('?') ||
    route.includes('#')
  ) {
    throw new Error('Game play navigation must stay relative to /play');
  }

  const segments = route.split('/');
  if (
    segments.some(segment => !segment || segment === '.' || segment === '..')
  ) {
    throw new Error('Game play navigation cannot move above /play');
  }

  return segments
    .map(segment => validatePathSegment(segment, 'Game play route'))
    .join('/');
}

export function getGamePlayPath(gameId: string, route = ''): string {
  const safeGameId = validatePathSegment(gameId, 'Game id');
  const safeRoute = normalizeGamePlayRoute(route);
  const basePath = `/${safeGameId}/play`;

  return safeRoute ? `${basePath}/${safeRoute}` : basePath;
}

export function getGamePlayRoute(
  pathname: string,
  gameId: string
): string | null {
  const basePath = getGamePlayPath(gameId);
  if (pathname === basePath) {
    return '';
  }

  const prefix = `${basePath}/`;
  if (!pathname.startsWith(prefix)) {
    return null;
  }

  try {
    return normalizeGamePlayRoute(pathname.slice(prefix.length));
  } catch {
    return null;
  }
}

export function isGamePlayPathname(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean);
  return segments.length >= 2 && segments[1] === 'play';
}

export function isGamePlayPathnameForGame(
  pathname: string,
  gameId: string
): boolean {
  return getGamePlayRoute(pathname, gameId) !== null;
}
