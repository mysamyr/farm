import type { Level } from '../../../types/index.js';

import { hasSolution } from './solver.js';

self.addEventListener('message', (event: MessageEvent<Level>) => {
  self.postMessage(hasSolution(event.data));
});
