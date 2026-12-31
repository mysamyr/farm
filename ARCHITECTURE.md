# Architecture

This document describes system mechanics. Repository rules and development workflow are indexed in
[AGENTS.md](AGENTS.md); game-specific conventions are in [games/AGENTS.md](games/AGENTS.md).

## Package responsibilities

- `apps/server`: Express APIs, authentication, rooms, matchmaking, sockets, and game registry.
- `apps/client`: React shell, catalog, lobby, shared room controls, and game routes.
- `packages/shared`: Core domain and socket contracts.
- `packages/client-core`: Client SDK for plugins, including shared UI and runtime hooks.
- `games/*`: Isolated game packages with `client/`, `shared/`, and, for multiplayer, `server/`.

## Server flow

- The registry provides catalog metadata for all games and server modules for multiplayer games. The read-only
  `games` table enables or disables registered games at runtime; the catalog and room entry points check it on each
  request. Single-player games
  may optionally register a namespaced Express router, but do not have room modules.
- Multiplayer actions enter through `game:action`. The core resolves the room and its registered game module, adapts
  Socket.io to `GameHandlerContext`, then calls the module's action handler.
- Game modules own authoritative game state and can implement lifecycle hooks for start, player removal or reconnect,
  and wins. The core broadcasts resulting state and notifications.
- Optional game routers mount under `/api/games/<id>`; unknown game API paths return JSON 404 responses.

## Client flow

- The shell loads catalog metadata from `GET /api/games`. Loaders registered in `apps/client/src/bootstrap.ts` import
  each plugin's config on demand; the registry caches configs and lazy-loads game boards.
- The shell owns catalog, lobby, room operations, and routing. A plugin owns its board and game-specific screens.
- Multiplayer rendering follows authoritative room state: idle returns to the lobby, running renders the board, and
  finished leaves final-state UI to the plugin. Single-player boards run without a game room.
- Plugins use `GamePlayRouter` from `@game/client-core` to keep nested play navigation scoped to the game's play path.

## Core chat

Room chat is a core feature. The client mounts it while a room is active; message history is stored separately from
room state so it is not exposed through room listings or game-state projections. Spectators can read but not send.
