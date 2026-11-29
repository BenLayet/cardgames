# @cardgames/game-api

Types and service interfaces shared by every game, in pure TypeScript, with no dependency.

- `deck.model.ts`: cards, decks, shuffles from a seed, `CardPlacement` (where a card lies on a table).
- `games.model.ts`: `GameDefinition`, what the home page and the setup screen know of a game, and `GAME_IDS`.
- `services/`: the interfaces of what the browser gives the games (audio, scheduler, settings, clock, stopwatch,
  language); the application gives their implementations.
- `assert.functions.ts`.

Run its tests with `pnpm --filter @cardgames/game-api test`, its lint with `pnpm --filter @cardgames/game-api lint`.
