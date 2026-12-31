import { afterEach, vi } from 'vitest';

import { resetGames } from './fake-db.js';

vi.mock('../services/db.js', () => import('./fake-db.js'));

afterEach(resetGames);
