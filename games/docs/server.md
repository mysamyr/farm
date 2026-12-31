# Game server conventions

Multiplayer games have a `server/` directory. Single-player games do not need a
game server module.

## Structure

Keep server implementation files directly in `server/`, without subdirectories:

- `index.ts`: export the game module's engine and action handler entry points.
- `constants.ts`: server-only constants.
- `engine.ts`: game state initialization and game logic.
- `handlers.ts`: action dispatch, validation, acknowledgements, and state updates.
- `helpers.ts`: supporting game logic.
- `types.ts` and other game-specific files: add only when needed, such as a
  visibility projection for games with hidden information.

Keep tests beside the files they test. Extend the root `tsconfig.node.json` in
`server/tsconfig.json`, disable emit, and include server and game shared sources.

## Integration

- Register the multiplayer module in `apps/server/src/games/modules.ts` using its
  shared metadata and exported server entry points.
- Receive game actions through the core `EVENTS.GAME_ACTION` route and the
  `GameHandlerContext` adapter; do not introduce a separate socket routing path.
- Validate actions on the server, update authoritative room state, and emit game
  state updates and notifications through the handler context as appropriate.
- Keep server-only implementation here and client/server contracts in `shared/`.
  Do not import another game's package.
