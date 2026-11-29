# __English__

Read `README.md` in this folder first: what each folder holds and how to run the game. The rules common to every game
are in the root `CLAUDE.md`; Spider and Bataille are the reference implementations.

- Keep `src/domain/` pure: no React, no store, no browser, no clock, no `Math.random` in the rules (ESLint checks it).
- Import only `@cardgames/game-api`, `@cardgames/cards` and `@cardgames/table-kit`, never another game.
