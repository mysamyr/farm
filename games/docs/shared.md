# Shared game conventions

Each game has a `shared/` directory for game-specific contracts and data needed
outside one runtime. Keep it independent of browser and server-only APIs.

## Structure

- `index.ts`: expose the shared entry point, including game metadata.
- `constants.ts`: shared configuration, rules, and other constants when needed.
- `types.ts`: game-specific shared state and contract types when needed.
- `socket.ts`: typed multiplayer actions and payloads when needed.
- `helpers.ts`: shared logic when needed.

Keep tests beside the files they test. Extend the root `tsconfig.json` in
`shared/tsconfig.json`, disable emit, and include the shared TypeScript sources.
The game's root TypeScript project references its shared and client projects and,
for multiplayer games, its server project.

## Contracts

- Use `@game/shared` for cross-game types, constants, and utilities; do not
  import another game's package.
- Keep game metadata available to the server registry, including for single-player
  games. Register metadata in `apps/server/src/games/modules.ts`.
- For multiplayer games, define typed game actions and keep rule keys consistent
  with the client configuration and server room rules.
