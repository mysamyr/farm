# Runtime and plugin contracts

For the full system design, see [the architecture overview](../ARCHITECTURE.md).

## Runtime flow

- The client gets game metadata from `GET /api/games`. The server registry provides implementations and metadata;
  the `games` table decides availability. Only registered games whose row has `enabled = true` are listed, and a game
  without a row is unavailable. This app only reads the table; an external admin panel manages it.
- A disabled game rejects room creation, joining, starting, and rematch votes with `ERROR.GAME_UNAVAILABLE`, and its
  optional API router returns 404. Matches already running continue, including spectating and reconnects.
- All game actions use `EVENTS.GAME_ACTION` with `{ roomId, action }`. The core routes the action to the room's game
  module through `GameHandlerContext`.
- Game modules emit authoritative state updates and optional notifications. Room lifecycle is state-driven:
  `idle -> running -> finished`.
- The server saves completed multiplayer matches and their account-specific outcomes in PostgreSQL. Players are
  counted at match start; spectators and games abandoned without a winner are not recorded. Browser-local history
  is not imported.
- `GET /api/profile/statistics?gameId=&page=&limit=` returns `{ items, total, page, limit }` with the signed-in
  account's matches, newest first. `gameId` (a multiplayer game) is optional; `page` defaults to 1 and `limit` to 10
  (max 50). `DELETE /api/profile/statistics` clears that account's history across games without affecting other
  players' results. Match results are written silently when a match ends and are never sent over the socket.
- The server owns rooms, matchmaking, player identity, and socket routing. Games own game-specific logic.

## Plugin boundaries

- Register multiplayer server modules in `apps/server/src/games/modules.ts` and client loaders in
  `apps/client/src/bootstrap.ts`. A new game appears only after its `games` row is enabled.
- Each game exposes a client `GameConfig`, shared types/constants, and server room/action handlers when multiplayer.
- Keep `GameConfig.rules[].key`, shared rule constants, and `room.rules` aligned.
- Do not import one game package from another. Use `@game/shared` for shared contracts and `@game/client-core` for
  plugin-facing client APIs.

## Identity and client state

- The server authenticates sockets from the session cookie and uses the database user ID for identity. The client
  mirrors the signed-in profile and opens the socket only while signed in.
- `GET /api/profile` includes the account's `language` (`en` or `ua`) and `theme` (`light` or `dark`).
  `PATCH /api/profile/preferences` accepts either or both fields, leaves omitted fields unchanged, and returns `204`
  on success. The request requires a signed-in session and the app origin. New accounts default to English and light
  theme. Signed-in changes apply immediately and save one request per preference at a time; the newest choice wins,
  and a failed save restores the last saved value. Account values replace the visitor values on sign-in and are kept
  after sign-out. Signed-out visitors keep their preferences in `localStorage` (`farm:preferences`); signed-in
  changes are never written there. The shell waits for the profile before rendering signed-in pages and mirrors the
  language to `<html lang>` (`ua` → `uk`).
- Auth packages are imported only by the shell and server; games access identity through `useIdentity`.
- Multiplayer routes require sign-in; single-player games remain available to signed-out visitors.
- Plugin-facing Zustand state belongs in `@game/client-core`; shell-only state belongs in `apps/client`.
- Room/game synchronization is centralized in `useRoomSubscriptions`. Running or finished games allow a 30-second
  reconnect grace period before a disconnected player is removed.
- Core translations belong in `client-core`; game-specific translations belong in each game's `client/i18n`.
