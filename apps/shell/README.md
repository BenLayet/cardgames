# @cardgames/shell

The Card Games application around the games.

- `src/components/app/`: the root (`AppStore` creates the screen of each game), the home page, the settings.
- `src/components/navigation/`: About, the update banner.
- `src/games.ts`: the games of the home page, in their order.
- `src/configuration.tsx`: the browser implementations of the services, given to the games.
- `src/locales/`: the texts of the application and of every game, in English and French ("tu").
- `src/style/`: the colours, fonts, z-index layers (`variables/layers.css`) and the order of every CSS file.
- `vite.config.ts`: Vite and the PWA; `pnpm build` writes `dist/`.

Run its tests with `pnpm --filter @cardgames/shell test`, its lint with `pnpm --filter @cardgames/shell lint`.
