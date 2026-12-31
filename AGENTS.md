# Repository guidance

This npm workspace monorepo has a core client/server shell and isolated game plugins. The core owns identity, rooms,
matchmaking, and socket routing; games provide their own client, shared contracts, and (when multiplayer) server logic.

Keep game packages independent: cross-game functionality belongs in `@game/shared` or `@game/client-core`, not in an
import from another game. See [the architecture overview](ARCHITECTURE.md) for the full system design.

## Reference

- [Runtime data flow, plugin contracts, and client/server boundaries](docs/runtime.md)
- [Development setup, commands, and test conventions](docs/development.md)
- [Game-specific development conventions](games/AGENTS.md)
