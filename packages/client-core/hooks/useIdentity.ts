import { useShallow } from 'zustand/react/shallow';

import { useIdentityStore } from '../store/index.js';

export function useIdentity() {
  return useIdentityStore(
    useShallow(s => ({
      identity: s.identity,
      setIdentity: s.setIdentity,
    }))
  );
}
