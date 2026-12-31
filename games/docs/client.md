# Game client conventions

Each game exposes its client configuration from `client/index.ts`. Put the
gameboard and other screens in `pages/`, with each page in its own directory.
Export a `GameConfig` for multiplayer or a `SinglePlayerGameConfig` for
single-player games. Register its lazy loader in `apps/client/src/bootstrap.ts`.

## Directories

- `components/`: components shared by pages.
- `constants/`: client-specific constants.
- `hooks/`: client hooks, including translation hooks.
- `i18n/`: translation types and dictionaries.
- `pages/`: game screens and their page-specific implementation and styles.
- `workers/`: optional web workers.
- `styles/`: optional shared styles, such as a CSS module composed by pages.
- `types/`: optional client-specific types.
- `utils/`: client utilities and non-component logic.

Use only directories needed by the game. Keep tests and component styles beside
their source files, using the same basename, for example `index.tsx` and
`index.module.css`. Shared styles in `styles/` can have their own names because
they are not tied to a single source file.

## Integration

- Use `@game/client-core` for shared client components, hooks, and plugin APIs;
  do not import another game's package.
- Keep game-specific copy in the game's [translations](client-i18n.md).
- For multiplayer games, expose game subscriptions through the configuration and
  keep rule keys aligned with the shared constants and server room rules.
- Extend the root `tsconfig.react.json` in `client/tsconfig.json`, enable the
  `development` custom condition, and include client and game shared sources.
