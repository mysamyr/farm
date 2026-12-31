# Runtime and plugin contracts

For the full system design, see [the architecture overview](../ARCHITECTURE.md).

## Runtime flow

- The client gets game metadata from `GET /api/games`; the server registry is the source of truth.
- All game actions use `EVENTS.GAME_ACTION` with `{ roomId, action }`. The core routes the action to the room's game
  module through `GameHandlerContext`.
- Game modules emit authoritative state updates and optional notifications. Room lifecycle is state-driven:
  `idle -> running -> finished`.
- The server owns rooms, matchmaking, player identity, and socket routing. Games own game-specific logic.

## Plugin boundaries

- Register multiplayer server modules in `apps/server/src/games/modules.ts` and client loaders in
  `apps/client/src/bootstrap.ts`.
- Each game exposes a client `GameConfig`, shared types/constants, and server room/action handlers when multiplayer.
- Keep `GameConfig.rules[].key`, shared rule constants, and `room.rules` aligned.
- Do not import one game package from another. Use `@game/shared` for shared contracts and `@game/client-core` for
  plugin-facing client APIs.

## Identity and client state

- The server authenticates sockets from the session cookie and uses the database user ID for identity. The client
  mirrors the signed-in profile and opens the socket only while signed in.
- Auth packages are imported only by the shell and server; games access identity through `useIdentity`.
- Multiplayer routes require sign-in; single-player games remain available to signed-out visitors.
- Plugin-facing Zustand state belongs in `@game/client-core`; shell-only state belongs in `apps/client`.
- Room/game synchronization is centralized in `useRoomSubscriptions`. Running or finished games allow a 30-second
  reconnect grace period before a disconnected player is removed.
- Core translations belong in `client-core`; game-specific translations belong in each game's `client/i18n`.
