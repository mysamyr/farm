# ARCHITECTURE.md

## 1. General Concept

Monorepo setup using npm workspaces. The Core app handles authentication-by-username, room creation, matchmaking,
theming, and dynamic event routing. Individual games act as isolated plugins implementing a strict client contract
(`GameConfig`). Multiplayer games additionally implement `ServerGameModule`; single-player games do not need a gameplay server.

## 2. Directory Layout

```
/
├── apps/
│   ├── server/             # Express + Socket.io (Core Routing, Rooms, Game Registry)
│   └── client/             # React shell: catalog, lobby, routing, rematch, theme, statistics
│       └── public/assets/banners/  # Per-game catalog banners (farm.jpeg, arena.jpeg)
├── games/
│   ├── farm/               # Game Plugin: Farm
│   │   ├── client/         # Gameboard, HelpModal, i18n, subscriptions, GameConfig export
│   │   ├── server/         # Game logic engine & action handlers
│   │   └── shared/         # Game-specific types, rules, metadata, event constants
│   ├── arena/              # Game Plugin: Arena (same layout)
│   └── shikaku/            # Client-only puzzle plugin: client/ UI, editor, worker; shared/ metadata
└── packages/
    ├── shared/             # Core types ONLY (User/Room, GameMetadata, BaseEngine, Socket protocols)
    └── client-core/        # Plugin SDK: generic UI/icons, socket, language, room/modal/snackbar state
```

## 3. Server Architecture

- **Game Handler Context (`GameHandlerContext`):** Abstraction layer that bridges Socket.io to game-agnostic handler code:
  - `on(event, handler)` – Register event listeners
  - `emitToRoom(roomId, event, payload)` – Broadcast to a room
  - `emitToSocket(socketId, event, payload)` – Send to specific socket
  - `getRoomById(roomId)` – Access room state
  - `kickPlayer(roomId, playerId)` – Blacklist + remove a player (game-initiated)
  - `getSocketData(key)` / `setSocketData(key, value)` – Socket session storage
  - `log(message, data)` – Structured logging

- **Server Game Module Interface (`ServerGameModule`):** Standard contract for game plugins:
  - `gameId: GameId`
  - `config: { minPlayers, maxPlayers }`
  - `metadata: MultiplayerGameMetadata` – Client-consumable game info (`mode: 'multiplayer'`, `id`, `name`, `emoji`, `color`, player limits)
  - `canStartGame?(room)` – Validation before game start
  - `addRoomFields()` – Initialize game-specific room fields (including `rules`)
  - `onGameStart?(io, room)` – Lifecycle hook when game begins
  - `onPlayerRemoved?(room, playerId)` – Handle player departure & Host Migration
  - `onPlayerReconnected?(room, oldPlayerId, newPlayerId)` – Handle reconnection
  - `onPlayerWin?(io, room, player)` – Handle win condition (notifications + rematch / post-game)
  - `handleAction?(ctx, payload, ack)` – Process game actions via `GameHandlerContext`

- **Game Registry:** Centralized catalog plus a multiplayer-only module registry, initialized at startup:
  - `register(module, router?)` – Register multiplayer metadata and its room module together
  - `registerSinglePlayer({ metadata, router? })` – Register single-player metadata without any room module
  - `get(gameId)` – Retrieve module by ID
  - `getAll()` – Access multiplayer modules; `getAllMetadata()` – Access both catalog modes
  - Type-safe game lookups
  - Metadata is exposed to the client via `GET /api/games`
  - Duplicate IDs and inconsistent metadata/module registrations fail at startup. Room creation only accepts IDs with multiplayer modules.
  - Optional Express routers are mounted at `/api/games/<id>` with JSON body parsing. Unknown game API endpoints return JSON 404 responses, not the SPA HTML.

- **Unified Game Action Router:** `registerAllGameFeatures()` intercepts `game:action` socket events and:
  1. Looks up the room by ID
  2. Retrieves the game module from the registry
  3. Creates a `GameHandlerContext` adapter (bridges Socket.io ↔ generic interface)
  4. Invokes `gameModule.handleAction(ctx, payload, ack)` with optional acknowledgment callback

- **Room Chat (`features/chat`):** Core, game-agnostic per-room chat.
  - `chat:send` (`{ roomId, text }`) – players only (spectators get `CHAT_READ_ONLY`); text is stripped of control
    characters/newlines, trimmed, 1–`VALIDATION.CHAT_MESSAGE.MAX_LENGTH` code points, throttled per socket.
  - `chat:message` (`{ roomId, message }`) – broadcast to the room; `chat:history` (`{ roomId }`) – ack with history.
  - History (last `CHAT_HISTORY_LIMIT` messages) lives in `chat.store.ts` keyed by room id, **not** on the room
    object, so it never leaks into `room:list` or game state projections. Cleared in `deleteRoom`; author ids are
    remapped on reconnect.

## 4. Client Architecture

### Shell & routing

- **`apps/client`** is a React Router shell. Routes live under `MainLayout` (`Header` + `<Outlet />`):
  - `/` – Catalog of available games
  - `/:gameId` – Multiplayer lobby; single-player games redirect to their play root
  - `/:gameId/play` – In-game board (`GameContainer`)
- **`activeGame`** is derived from the URL (`useActiveGame`), not from a dedicated auth store. Invalid game IDs redirect to the catalog.
- On first visit, a required `ChangeNameModal` is shown until a username is set.

### Header & chrome

- Shared `Header` (desktop tools + mobile `Sidebar`): logo/catalog link, online count, language, light/dark theme, help, username.
- Help is context-aware: catalog shows `SiteRulesModal`; a selected game shows that plugin’s `HelpModal`.
- Leaving an in-progress room is confirmed from the header on the play route. Navigating back to the catalog from an idle room leaves that room (`cleanupCurrentIdleRoom`).
- Single-player play keeps help, statistics, and the shared header, but hides room controls, spectator counts, chat, and rematch overlays.
- Theme is stored in localStorage and applied as `data-theme`. The active game’s `metadata.color` is applied as `data-accent`.

### Catalog & lobby

- **Catalog** lists both modes from `GET /api/games` (`useGames` / `useGamesStore`). Each `GameCard` uses plugin `GameConfig` for localized title, short description, and banner (`bannerUrl` under `apps/client/public/assets/banners/`). Multiplayer cards show player limits and live open-room counts and open the lobby. Single-player cards show "Single player", omit rooms, and enter play directly.
- **Game page** (`ActionBar` + room grid + `ActiveRoom`) filters rooms by `activeGame`. Room create/join/kick/start stay in the client shell; games only supply rule labels via `GameConfig.rules`.

### Plugin loading

- Game loaders are registered in `apps/client/src/bootstrap.ts` (the only place that names concrete games). `GameRegistry` stays game-agnostic:
  - `registerLoader(gameId, loader)` – Dynamic `import()` of the plugin’s `GameConfig`
  - `loadConfig(gameId)` – Load and cache config
  - `getLazyGameboard(gameId)` – `React.lazy` wrapper around `config.GameboardPage`
- **`GameContainer`** validates plugin identity/mode against catalog metadata and shares lazy-loading/error handling across modes. Multiplayer entry waits for room rejoin, then renders by `room.state`:
  - `idle` → navigate back to `/:gameId` lobby
  - `running` → Suspense-load `GameboardPage`
  - `finished` → plugin `GameboardPage` (the game owns its finished-state UI)
- Single-player entry needs no room, socket ID, or connected socket. `SinglePlayerEntry` blocks board entry if membership exists, asks for confirmation, and starts only after a successful leave acknowledgment. Cancel returns to the room; disconnect/timeout/leave errors remain blocked with retry/cancel controls. Restored membership triggers the same guard, without room-driven redirects replacing the solo URL.
- The shell still fetches the catalog from the server and maintains its shared connection/identity UI. "Client-only" does not mean offline bootstrap or zero background socket traffic.
- Play routes are nested below `/:gameId/play/*`. Plugins use
  `GamePlayRouter` / `useGamePlayRouter` from `@game/client-core` so their
  navigation remains scoped to `/{gameId}/play` and cannot escape with absolute
  paths or `..`. Arena uses canonical `/arena/play/prepare` and
  `/arena/play/fight` routes; stale or invalid child routes are replaced from
  authoritative room state. Games with a single screen, such as Farm, keep the
  bare `/{gameId}/play` route through the same router.
- Shikaku enters `/shikaku/play/levels` directly (no start screen). Its editor
  uses `editor` or `editor/<custom-level-id>` and its board uses `game/<level-id>`.
  Custom-level route IDs encode names into URL-safe segments, so direct links,
  refresh, and browser history also work with non-ASCII names. Locked, deleted,
  and unknown level URLs return to levels.
- **`GameSubscriptions`** runs the plugin’s `useGameSubscriptions` hook (win event → confetti). Pre-game readiness, mid-game rematch, and post-game rematch votes use `RematchModal` in `apps/client` (driven by `room.vote`).

### Client Game Module Interface (`GameConfig`)

Each game’s `client/index.ts` exports a `GameConfig`:

- Common: `mode`, `id`, `color`, `emoji`, `bannerUrl`
- `title(language)` / `shortDescription(language)` – Localized catalog copy
- Multiplayer only: `minPlayers`, `maxPlayers`, `rules: { key, label(language) }[]` – Lobby rule controls (keys match server `GAME_RULES`)
- `GameboardPage` – Root in-game UI
- In-game multi-screen navigation – Use `GamePlayRouter` and
  `useGamePlayRouter`; do not use raw React Router navigation from a plugin
- `HelpModal` – Game rules modal (uses shared `HelpModal` layout from client-core)
- Multiplayer only: `useGameSubscriptions({ onCurrentUserWon })` – Socket listeners for that game’s state
- Single-player configs require neither room rules nor a subscription hook. Boards own their state, REST requests, restart flow, and result screens.
- Shikaku has no gameplay server or REST API. Built-in progress and custom levels
  are stored in browser localStorage; custom-level validation runs in a bundled
  Web Worker. Completing either kind of puzzle records a local solo result.
  Help, completion, delete/reset confirmation, buttons, and error notifications
  use client-core UI; resetting puzzle progress does not clear game statistics.
- Use `isMultiplayerGame` / `isSinglePlayerGame` from `@game/shared/utils` to narrow either metadata or client configs. Both return false for missing values; use `!isSinglePlayerGame(game)` when missing metadata should remain allowed.

### Single-player registration and statistics

Add a game ID to `GameId`, register its lazy client loader in `bootstrap.ts`, and register its metadata in server `games/modules.ts`. A client-only plugin needs only client/shared exports:

```ts
// metadata has mode: 'single-player'; no player limits or room module
gameRegistry.registerSinglePlayer({ metadata: GAME_METADATA });
// For a game with REST support, pass its exported Express router:
gameRegistry.registerSinglePlayer({
  metadata: GAME_METADATA,
  router: gameRouter,
});
```

These are alternative registrations, not two registrations of the same ID. Express types and dependencies for an optional router belong to that game's server package; games do not import the shell/server app. Request validation and authorization are the router's responsibility. The shell's locally generated user ID is not authentication.

The shell provides a game-scoped statistics callback through the plugin SDK:

```ts
import { useState } from 'react';
import { useSinglePlayerStatistics } from '@game/client-core/hooks';
import { uuid } from '@game/shared/utils';

// Inside the board: create a new ID at attempt start and keep it for that attempt.
const reportResult = useSinglePlayerStatistics();
const [sessionId] = useState(uuid);
// On completion; use the same ID if retrying a failed save.
const response = reportResult({ sessionId, winner: true, durationMs });
// response: { ok: true, duplicate: boolean } or
// { ok: false, error: 'invalid-result' | 'storage-unavailable' }
```

Use `uuid()` for `sessionId` when creating an attempt; persist the ID alongside resumable game state if the game supports refresh/resume. Do not generate IDs at result-report time. Failed reporting also shows a shell notification. IDs must be nonempty strings of at most 128 characters; duration is finite and nonnegative.

Results use existing version-1 local statistics (`players: 1`); only ten recent full records per game are retained. Completed solo session IDs are retained in the same storage document to deduplicate retries even after history eviction. This identifier ledger grows with completed attempts and is cleared by resetting statistics. These are local results, not authoritative scores. Existing multiplayer room-transition recording is unchanged.

### Client state: what lives where

Zustand is split on **who reads it**, not on “global vs local”. There is no `useAuthStore`.

**`@game/client-core` (`packages/client-core/store/index.ts`)** — plugin-facing runtime that `games/*/client` may import via hooks:

| Slice    | Store / hook                       | Put it here when                                                              |
| -------- | ---------------------------------- | ----------------------------------------------------------------------------- |
| Language | `useLanguageStore` / `useLanguage` | Games need `LanguageCode`, `translation` (errors, `youWin`), or `setLanguage` |
| Rooms    | `useRoomsStore` / `useRoom`        | Games read/write `currentRoom` / `rooms` from socket updates                  |
| Modal    | `useModalStore` / `useModal`       | Games open dialogs (e.g. Farm trade) through the shared host                  |
| Snackbar | `useSnackbarStore` / `useSnackbar` | Games show toasts for action errors / notifications                           |

Do **not** add a slice to client-core unless a game board (or a primitive games already import, such as `WinningAnimation`) must read or write it.

**UI components: what lives where**

Generic, game-agnostic primitives stay in `packages/client-core/components` so plugins can reuse them (now or later): `Button`, `Dropdown`, `SplitButton`, `Slider`, `Modal` (the dialog host for `useModal`), `Snackbar`, `ConfirmationModal`, `HelpModal`, `WinningAnimation`, and `icons/*`.

Components tied to shell features live in `apps/client/src/components`, grouped by UI kind (not product feature): `layout/` (`MainLayout`), `modals/` (`ChangeNameModal`, `SiteRulesModal`, `StatisticsModal`, `RematchModal`), `ui/` (`Header`, `Sidebar`, `Tag`, `RematchPlayerList`, `MatchDetails`). Page-only widgets stay under `pages/<Page>/components` (e.g. `LastMatchSummary`). App wiring such as `GameSubscriptions` stays at the components root. A component belongs in the shell as soon as it reads shell state (games catalog, theme, username, connection), routing, or shell-only copy.

**`apps/client` (`apps/client/src/store/index.ts`)** — shell-only; games must not import this module:

| Slice         | Store / hook                           | Put it here when                                                                        |
| ------------- | -------------------------------------- | --------------------------------------------------------------------------------------- |
| Games catalog | `useGamesStore` / `useGames`           | Metadata from `GET /api/games`, lobby/catalog only                                      |
| Theme         | `useThemeStore` / `useTheme`           | `data-theme` chrome; games do not toggle theme                                          |
| Username      | `useUsernameStore` / `useUsername`     | Header / name modal; socket auth still uses `LOCAL_STORAGE_KEY.USERNAME` in client-core |
| Connection    | `useConnectionStore` / `useConnection` | Online count and rejoin gate for routing                                                |
| Chat          | `useChatStore` / `useChat`             | Room chat messages, open state, unread count (`useChatSubscriptions` syncs it)          |

**Adding state — checklist**

1. If `games/*/client` needs it (or will need it as shared UI), put the slice and hook in `@game/client-core`.
2. If only the catalog, lobby, header, rematch overlay, or statistics need it, put it in `apps/client`.
3. Persist with `localStorage` next to the owner package: identity/language keys in client-core; theme/statistics keys in the shell.
4. Game-specific board state stays in that game’s client (or on `room` via `game:state_update`). Never import one game from another.

### Room chat

- `ChatButton` (fixed bottom-left, unread badge) and `ChatPanel` (desktop popup / mobile bottom sheet) are mounted by
  `MainLayout` only while `currentRoom` is set; `main` gets extra bottom padding so content is not covered.
- `useChatSubscriptions` resets the store when the room changes, requests `chat:history` (counted as read) on room
  change and reconnect, and appends `chat:message` events (unread increments only while closed, not for own messages).
- Messages render as plain React text (never HTML). Spectators see the chat read-only.

### i18n

- Core copy (catalog, dashboard, header, errors, post-game) is in `client-core` (`en` / `ua`).
- Game copy lives in each plugin (`games/<id>/client/i18n/`) and is accessed through that game’s translation helper (e.g. `useFarmTranslation`). Games must not put UI strings into core translations.

## 5. Plugin Contract Guidelines

- A game package **MUST NOT** import anything from other game packages.
- A game **client** may depend on `@game/client-core` (plugin SDK: shared UI and icons, language, room/modal/snackbar hooks, socket helpers) and `@game/shared`.
- A game **server** and **shared** layer must not import shell apps or other game packages. Shared core contracts come from `@game/shared`; an optional game REST server may additionally depend on Express.
- Display metadata is split:
  - Server `GameMetadata` – stable id, fallback name, emoji, accent color, player limits (for `/api/games`)
  - Client `GameConfig` – banners, localized titles/descriptions, rule labels, UI entry points
- Communication for multiplayer gameplay MUST follow the pattern:
  - Client -> Server: `game:action` `{ roomId, action: { type, ...payload } }`
  - Server -> Client: `game:state_update` `{ state }` | `game:error` `{ message }`
- Single-player games may run entirely in the browser or call their optional namespaced REST endpoints. Do not create fake rooms or socket gameplay modules for them.
