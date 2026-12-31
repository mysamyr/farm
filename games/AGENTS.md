# Game development conventions

Games are organized into `client/`, `shared/`, and, for multiplayer games, `server/`.
Keep game-specific implementation inside its game package and use shared packages for
cross-game functionality.

Keep tests beside their source files and use the same basename, for example
`engine.ts` and `engine.test.ts`.

## Client

- [Client structure and integration](docs/client.md)
- [Client translations](docs/client-i18n.md)

## Server

- [Multiplayer server structure and integration](docs/server.md)

## Shared

- [Shared game contracts and structure](docs/shared.md)
