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
- plain TypeScript stores for state (`src/state/store.ts`): a class per component holds its state, changes it with [immer](https://immerjs.github.io/immer/) and is read by the view through `useValues` and a `selectors` object of pure functions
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
pnpm build        # type check and production build into dist/
pnpm preview      # serve the production build
```

## Solvable Spider deals

Every Spider game can be won: the deal is not shuffled at random, it is picked from a list of deals that a solver has won. `src/model/spider-deals.ts` holds, for each number of cards and of suits, 1000 seeds of shuffles whose deal the solver won (`src/model/spider-solver.ts`, which sees the face down cards and the stock). Each solution is replayed with the rules of the game before its seed is kept. A list is made again with:

```sh
node scripts/find-solvable-spider-deals.ts 104 4 1000   # card count, suit count, number of deals
```

The solver does not win every deal that can be won. When the lists were made, it won 1000 deals out of 1000 tried with 104 cards and 1 suit, 1000 of 1013 with 2 suits, 1000 of 1414 with 4 suits (about 50 minutes on 4 processors), with 52 cards 1000 of 1001, 1009 and 1059, and with 26 cards (1 or 2 suits only) 1000 of 1046 and 1069. With 104 cards and 4 suits, the list therefore leaves out the deals the solver found too hard. A change to the shuffle or to the order of `createSpiderDeck` changes the deal of every seed, so the lists must then be made again.

## Structure

```
src/
  components/
    app/              root component, settings
      home/           list of games
      setup/          setup screen shared by every game
      battle/         battle flow: setup, game
      memory/         memory flow: setup, game (grid layout)
      eights/         crazy eights flow: setup, game (table layout, pass the device)
      pouilleux/      old maid flow: setup, game (same table as crazy eights)
      spider/         spider solitaire flow: setup, game
    card/             card views and animation
    fireworks/, tomatoes/  end-of-game effects
  model/              deck creation, card values, game registry, spider, memory, crazy eights and old maid rules
  services/           service interfaces (audio, language, scheduler, settings)
  adapters/           browser implementations of those services
  configuration.tsx   wires adapters into the app
  locales/            en and fr translations
  assets/             card SVGs and audio
  style/              CSS
  test/               test fakes
e2e/                  end-to-end tests of what happens on screen (Playwright)
public/               icons for the PWA
docs/                 notes on animations and CSS selectors
```

## Versioning

The version in `package.json` is shown at the bottom of the About window (the info button of the home page), with the commit and the build date.

A pull request does not change the version. It carries one label instead, which a check requires:

- `minor` (`1.1.0`, `1.2.0`…): a new feature or a visible change.
- `patch` (`1.0.1`…): nothing changes visually.

The check skips draft pull requests. Open a pull request as a draft, add its label, then mark it ready for review: the check then runs once, with the label already there.

Once the pull request is merged into `main`, the *Version* workflow (`.github/workflows/version.yml`) raises the version in `package.json` as the label says, commits it on `main` and tags it `vX.Y.Z`. Pull requests opened at the same time therefore never conflict on the version, and their titles carry no version number.

## Deployment

The app is hosted on AWS Amplify. `amplify.yml` installs pnpm, runs `pnpm install --frozen-lockfile` and `pnpm run build`, and publishes `dist/`.
