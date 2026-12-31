# Game client translations

- Keep `client/i18n/` to exactly `types.ts` and `index.ts`.
- Define separate `GameTranslation` and `HelpTranslation` shapes in `types.ts`;
  keep language dictionaries (`en`, `ua` etc.) in `index.ts`.
- Each locale must contain separate `game` and `help` objects.
- Every `game` object must include `name` and `shortDescription` strings. Map
  them to `title` and `shortDescription`, respectively, in the client game config.
- Export `get<Game>Translations(lang)` and a
  `Record<LanguageCode, { game: GameTranslation; help: HelpTranslation }>` map,
  selecting with `translations[language] ?? translations.en`.
- Define and export `use<Game>Translation()` and `use<Game>HelpTranslation()` in
  `client/hooks/use<Game>Translation.ts`. Use `useLanguage` from `@game/client-core/hooks`
  to select translations; return `game` for game code and `help` for help dialogs.
- Every game must provide `client/components/<Game>HelpModal.tsx` as its default
  export and assign it to `HelpModal` in its client configuration. Use the shared
  `HelpModal` component and `use<Game>HelpTranslation()` for translated help content.
