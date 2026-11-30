# @cardgames/spider

Spider solitaire, with 1, 2 or 4 suits, and deals a solver has won.

- `src/domain/`: the rules in pure TypeScript and the interface of its saves.
- `src/save/`: its saves in the browser (`localStorage`).
- `src/solver/`: the solver in a web worker, which finds the solution of a deal when the player gives up.
- `src/ui/`: its screen (setup, then game) and its table, its CSS.
- `src/definition.ts`: its `GameDefinition`; `src/index.ts`: what the application uses of it.
- `scripts/find-solvable-spider-deals.ts`: makes the lists of deals the solver won (see the root README).

Run its tests with `pnpm --filter @cardgames/spider test`, its lint with `pnpm --filter @cardgames/spider lint`.
