import { CHAT_HISTORY_LIMIT, Theme, type GameId } from '@game/shared/constants';
import type { ChatMessage, GameMetadata } from '@game/shared/types';
import { create } from 'zustand';

// ─── Theme ──────────────────────────────────────────────────────────────────

interface ThemeSlice {
  theme: Theme;
  setTheme: (nextTheme: Theme) => void;
}

export const useThemeStore = create<ThemeSlice>(set => ({
  theme: Theme.LIGHT,
  setTheme: theme => set({ theme }),
}));

// ─── Profile ─────────────────────────────────────────────────────────────────

interface ProfileSlice {
  /** Signed-in user whose first profile request has finished, successfully or not. */
  settledUserId: string | null;
  setSettledUserId: (userId: string | null) => void;
}

export const useProfileStore = create<ProfileSlice>(set => ({
  settledUserId: null,
  setSettledUserId: settledUserId => set({ settledUserId }),
}));

// ─── Connection ──────────────────────────────────────────────────────────────

interface ConnectionSlice {
  online: number;
  rejoinSettled: boolean;
  setOnline: (online: number) => void;
  setRejoinSettled: (settled: boolean) => void;
}

export const useConnectionStore = create<ConnectionSlice>(set => ({
  online: 0,
  rejoinSettled: false,
  setOnline: online => set({ online: Math.max(online, 1) }),
  setRejoinSettled: settled => set({ rejoinSettled: settled }),
}));

// ─── Games ───────────────────────────────────────────────────────────────────

interface GamesSlice {
  games: GameMetadata[];
  loading: boolean;
  error: string | null;
  setGames: (games: GameMetadata[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  getGame: (gameId: GameId) => GameMetadata | undefined;
  getDefaultGameId: () => GameId | null;
}

export const useGamesStore = create<GamesSlice>((set, get) => ({
  games: [],
  loading: true,
  error: null,
  setGames: games => set({ games, loading: false, error: null }),
  setLoading: loading => set({ loading }),
  setError: error => set({ error, loading: false }),
  getGame: gameId => get().games.find(g => g.id === gameId),
  getDefaultGameId: () => get().games[0]?.id ?? null,
}));

interface FavoritesSlice {
  userId: string | null;
  generation: number;
  gameIds: GameId[];
  loaded: boolean;
  pendingIds: GameId[];
  startSession: (userId: string | null) => number;
}

export const useFavoritesStore = create<FavoritesSlice>((set, get) => ({
  userId: null,
  generation: 0,
  gameIds: [],
  loaded: false,
  pendingIds: [],
  startSession: userId => {
    const generation = get().generation + 1;
    set({ userId, generation, gameIds: [], loaded: false, pendingIds: [] });
    return generation;
  },
}));

// ─── Chat ────────────────────────────────────────────────────────────────────

interface ChatSlice {
  roomId: string | null;
  messages: ChatMessage[];
  isOpen: boolean;
  unread: number;
  reset: (roomId: string | null) => void;
  setHistory: (roomId: string, history: ChatMessage[]) => void;
  addMessage: (roomId: string, message: ChatMessage, isOwn: boolean) => void;
  setOpen: (isOpen: boolean) => void;
}

export const useChatStore = create<ChatSlice>((set, get) => ({
  roomId: null,
  messages: [],
  isOpen: false,
  unread: 0,
  reset: roomId => set({ roomId, messages: [], unread: 0, isOpen: false }),
  setHistory: (roomId, history) => {
    if (get().roomId !== roomId) return;
    const known = new Set(history.map(message => message.id));
    const live = get().messages.filter(message => !known.has(message.id));
    set({ messages: [...history, ...live].slice(-CHAT_HISTORY_LIMIT) });
  },
  addMessage: (roomId, message, isOwn) => {
    const state = get();
    if (state.roomId !== roomId) return;
    if (state.messages.some(existing => existing.id === message.id)) return;
    set({
      messages: [...state.messages, message].slice(-CHAT_HISTORY_LIMIT),
      unread: state.isOpen || isOwn ? state.unread : state.unread + 1,
    });
  },
  setOpen: isOpen => set(isOpen ? { isOpen, unread: 0 } : { isOpen }),
}));
