# Cardgames

A browser collection of card games. The home page lists the games. Two are playable, the others are shown as coming soon.

- **Battle** (*la bataille*), against the computer or between 2 to 6 people on the same device. Each player turns over the top card of their pile; the highest card takes all the cards of the round, which go under its pile. When several players tie on the highest card, only they play a battle: each one adds a face-down card and a face-up one. A player without any card is out; the last player with cards wins.
- **Memory**, alone or between 2 to 6 people on the same device, with 16, 24, 36 or 52 cards laid face down in a grid. Two cards of the same rank and colour make a pair. A player turns two cards over: a pair is kept and the player plays again; otherwise the cards are turned back, by a tap or after 2 seconds, and the next player plays. Alone, the game counts the attempts; otherwise the player with the most pairs wins. The same grid can be dealt again at the end.
- **Crazy Eights** (*huit américain*), against the computer or between 2 to 6 people on the same device, 7 cards each between two, 5 from three. A card is laid on the discard pile when it has the suit to follow or the rank of the top card; an eight is laid on anything and its player names the suit to follow. Without a card to lay, the player draws one, and may lay it. The first player without cards wins. Between humans, each hand stays hidden until its player, the device in their hands, shows it.
- **Old Maid** (*pouilleux*), against the computer or between 2 to 6 people on the same device. The jack of clubs is taken out and the 51 other cards are all dealt; everyone lays down their pairs (same rank and colour). In turn, each player draws a hidden card from the hand of the next player and lays down the pair it makes. The player left with the jack of spades loses.
- **Spider solitaire**, with 1, 2 or 4 suits. Two decks are dealt into ten columns. A card goes on a card one rank higher of any suit, or on an empty column; a run of the same suit in descending order moves as a whole. Each deal from the stock adds one card to every column, and needs every column to hold a card. A run from king to ace of the same suit is removed; removing eight wins. Cards move by drag and drop or by a click: a card that can go to a single column goes there right away, otherwise the possible columns light up and the next click picks one. A hint button shows the useful moves one after the other, most useful first, or suggests dealing. Moves can be undone. The game in progress is saved in the browser after each move and can be resumed from the Spider screen after the application is closed.

Features: a setup screen per game (for Battle: Solo against the computer or 2 to 6 players, and the deck size, 12, 16, 32 or 52 cards, among those that give each player at least 4 cards), number of suits for Spider, English and French, music and sound effects, animated cards, and installable as a PWA that works offline.

## Stack

- [React 19](https://react.dev/) and TypeScript
- [Vite](https://vite.dev/) for dev server and build, [Vitest](https://vitest.dev/) for tests
- plain TypeScript stores for state (`packages/table-kit/src/state/store.ts`): a class per component holds its state, changes it with [immer](https://immerjs.github.io/immer/) and is read by the view through `useValues` and a `selectors` object of pure functions
- [i18next](https://www.i18next.com/) / react-i18next for translations
- the browser's Web Animations API for card animations, without a library (see `docs/ANIMATIONS.md`)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) for the manifest and service worker
- Bootstrap and Font Awesome for UI

## Getting started

Requires Node.js and [pnpm](https://pnpm.io/) (version pinned in `package.json`).

```sh
pnpm install
pnpm dev          # dev server, exposed on the local network
pnpm test         # run tests once
pnpm test:watch   # run tests in watch mode
pnpm test:e2e     # end-to-end tests in Chromium, Playwright starts the dev server (first: pnpm exec playwright install chromium)
pnpm lint         # ESLint
pnpm build        # type check and production build into apps/shell/dist/
pnpm preview      # serve the production build
pnpm new-game crapette "Russian Bank" "Crapette"   # a new game from the template, see CONTRIBUTING.md
```

## Solvable Spider deals

Every Spider game can be won: the deal is not shuffled at random, it is picked from a list of deals that a solver has won. `games/spider/src/domain/spider-deals.ts` holds, for each number of cards and of suits, 1000 seeds of shuffles whose deal the solver won (`games/spider/src/domain/spider-solver.ts`, which sees the face down cards and the stock). Each solution is replayed with the rules of the game before its seed is kept. A list is made again with:

```sh
node games/spider/scripts/find-solvable-spider-deals.ts 104 4 1000   # card count, suit count, number of deals
```

The solver does not win every deal that can be won. When the lists were made, it won 1000 deals out of 1000 tried with 104 cards and 1 suit, 1000 of 1013 with 2 suits, 1000 of 1414 with 4 suits (about 50 minutes on 4 processors), with 52 cards 1000 of 1001, 1009 and 1059, and with 26 cards (1 or 2 suits only) 1000 of 1046 and 1069. With 104 cards and 4 suits, the list therefore leaves out the deals the solver found too hard. A change to the shuffle or to the order of `createSpiderDeck` changes the deal of every seed, so the lists must then be made again.

## Structure

One repository, one [pnpm workspace](https://pnpm.io/workspaces) (`pnpm-workspace.yaml`). The packages are used from their TypeScript sources, with no build of their own and no version to publish: a change to a shared package and to the games that use it goes in one pull request. A package imports another by its name and the path of a file, for example `@cardgames/cards/CardView.tsx`.

```
packages/
  game-api/           types and service interfaces shared by every game: cards and deck, game definition,
                      audio, scheduler, settings, clock, stopwatch, language; pure TypeScript, no dependency
  cards/              card views and their animation, card faces (src/assets/cards/), scripts/french-card-faces.ts
  table-kit/          what every game table shares: setup screen, top bar, table actions, end message,
                      fireworks, crying face, sparks, modal, the Store class (src/state/store.ts), the screen
                      of a game (game-screen.store.ts), the table of hands (hand-table/), the saves in
                      localStorage, the test fakes
games/
  battle/             Bataille       each game: src/domain/ its rules in pure TypeScript and its save service,
  memory/             Memory                    src/save/ its localStorage adapters, src/ui/ its stores and views,
  eights/             Huit américain            src/definition.ts what the home page and the setup screen
  pouilleux/          Pouilleux                 need to know about it
  spider/             Spider         (and scripts/find-solvable-spider-deals.ts)
apps/
  shell/              the application: home page, settings, About, update banner, audio and language,
                      translations (src/locales/), styles (src/style/), the list of games (src/games.ts),
                      the wiring of the services (src/configuration.tsx), Vite and the PWA (vite.config.ts)
templates/game/       the template of a new game, copied by scripts/new-game.ts (pnpm new-game)
e2e/                  end-to-end tests of what happens on screen (Playwright)
docs/                 notes on animations
eslint/               the rule that checks the dependencies of each package
```

The version of the application is the one of the `package.json` at the root; the build goes to `apps/shell/dist/`.

### Rules of the workspace

ESLint (`pnpm lint`) fails when a file breaks them:

- each package imports only what its `package.json` declares (`eslint/declared-dependencies.js`; tests, configurations and scripts may also use the tools of the root `package.json`);
- a game never imports another game, and the shared packages (`packages/*`) know no game and not the application;
- the domain of a game (`games/*/src/domain/`) and `packages/game-api` are pure TypeScript: no React, no texts, no store, no import of the game's `ui/` or `save/`, no browser, storage, timer or `Date.now()`;
- the application uses a game only through its entry point, `games/<game>/src/index.ts` (the `exports` of its `package.json`; its test fakes and CSS files aside).

Each package has its own `lint` and `test` scripts, for example `pnpm --filter @cardgames/spider test`. On a pull request, CI checks only the packages it changes and those that depend on them (`pnpm --filter "...[origin/main]"`), then builds the application and runs the end-to-end tests; a change outside the packages (configuration, lockfile, `e2e/`) checks everything, and so does every push to main. `.github/CODEOWNERS` asks the owners of a game to review the pull requests that change it.

## Versioning

The version in `package.json` is shown at the bottom of the About window (the info button of the home page), with the commit and the build date.

A pull request does not change the version. It carries one label instead, which a check requires:

- `minor` (`1.1.0`, `1.2.0`…): a new feature or a visible change.
- `patch` (`1.0.1`…): nothing changes visually.

The check skips draft pull requests. Open a pull request as a draft, add its label, then mark it ready for review: the check then runs once, with the label already there.

Once the pull request is merged into `main`, the *Version* workflow (`.github/workflows/version.yml`) raises the version in `package.json` as the label says, commits it on `main` and tags it `vX.Y.Z`. Pull requests opened at the same time therefore never conflict on the version, and their titles carry no version number.

## Deployment

The app is hosted on AWS Amplify. `amplify.yml` installs pnpm, runs `pnpm install --frozen-lockfile` and `pnpm run build`, and publishes `dist/`.
