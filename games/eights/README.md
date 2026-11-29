# @cardgames/eights

Huit américain (Crazy Eights): lay the right card before the others.

- `src/domain/`: the rules in pure TypeScript and the interface of its saves.
- `src/save/`: its saves in the browser (`localStorage`).
- `src/ui/`: its screen (setup, then game) and its table, its CSS.
- `src/definition.ts`: its `GameDefinition`; `src/index.ts`: what the application uses of it.

Run its tests with `pnpm --filter @cardgames/eights test`, its lint with `pnpm --filter @cardgames/eights lint`.
