# @cardgames/table-kit

What every game table shares.

- `state/store.ts`: the `Store` class (state changed with immer, read by the views with `useStore` / `useValues`).
- `game-screen.store.ts`: `GameScreenStore`, the screen of a game: its setup screen, then the game, Resume and Play again.
- `setup/`: the setup screen of every game, from its `GameDefinition`.
- `navigation/`: `AppBar` (the top bar), `TableActions` (status line and actions), `RulesModal`.
- `end-message/`, `fireworks/`, `crying-face/`, `sparks/`, `modal/`.
- `hand-table/`: the table of hands of Huit américain and Pouilleux (layout and CSS).
- `adapters/`: `LocalStorageVariantStore` (one save per kind of game), migrations, scheduler, clock and stopwatch.
- `hooks/`: `useMeasure`, `usePressRepeat`.
- `test/fakes.ts`: the fakes of the services for the tests, and `fakeVariantSaveService` for a game's saves.
- `styles/`: the CSS of these components, imported by the application.

Run its tests with `pnpm --filter @cardgames/table-kit test`, its lint with `pnpm --filter @cardgames/table-kit lint`.
