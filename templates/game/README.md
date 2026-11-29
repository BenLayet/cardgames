# __English__

Made with `pnpm new-game`. The rules here are those of the template (each player in turn draws a card or passes, the highest
total after a few rounds wins): replace them with the rules of the game, then its table.

- `src/domain/`: the rules, in pure TypeScript (`__folder__.model.ts`: a move is plain data, `applyMove(game, move)`
  returns the next game), and the save service interface.
- `src/save/`: the saves in the browser (`localStorage`), one per kind of game, with a version number.
- `src/ui/`: the screen (`__folder__.component.*`: the shared setup screen, then the game) and the game table
  (`game/`: state, selectors, store, layout, view), `__folder__.css`.
- `src/definition.ts`: what the home page and the setup screen need to know (players, options). `available: false`
  keeps the game off the home page until it can be played.
- `src/index.ts`: all that the application uses of the game.

Work on it:

```sh
pnpm dev                                  # then open http://localhost:5173/?game=__id__
pnpm --filter @cardgames/__folder__ test  # its unit tests
pnpm --filter @cardgames/__folder__ lint
```

Before it is listed (`available: true`): the rules in both languages (`rules.__id__` in the translations of
`apps/shell/src/locales/`, the game in `GAMES_WITH_RULES` of `packages/table-kit/src/navigation/rules.ts`), the texts in
English and French ("tu"), an end-to-end test in `e2e/`, and every point of the root `CLAUDE.md`.
