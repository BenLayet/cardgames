# CLAUDE.md

See `README.md` for the stack, the commands, the structure and the versioning, and `docs/ANIMATIONS.md` for card movements.

Each package (`packages/*`, `games/*`, `apps/shell`) has a short `CLAUDE.md` and `README.md` of its own. `CONTRIBUTING.md` says how a change goes from an issue to the application.

## Guideline for a new game

A new game starts from the template: `pnpm new-game <id> "<English name>" "<French name>"` (CONTRIBUTING.md), which already follows most of these rules. Every new game follows these rules, so that all games look and behave the same way. Spider (`games/spider/`) and Bataille (`games/battle/`) are the reference implementations.

Each game is a package of the workspace, `games/<game>/`: `src/domain/` for its rules in pure TypeScript, `src/save/` for its `localStorage` adapters, `src/ui/` for its stores and views, `src/definition.ts` for its `GameDefinition`. It uses only the shared packages (`packages/game-api`, `packages/cards`, `packages/table-kit`), never another game; the application (`apps/shell`) lists it and shows it.

### 1. A menu to configure the game

- Before playing, the game shows its setup screen: the shared `Setup` component in `packages/table-kit/src/setup/`, not a screen of its own.
- The options it offers come from the game's `GameDefinition` (type in `packages/game-api/src/games.model.ts`, given by the game in `src/definition.ts` and listed in `apps/shell/src/games.ts`) (players, `cardCountOptions`, `suitCountOptions`, hints…). Add a field there when a new kind of option is needed, rather than a special case in the setup view.
- Text fields of the setup (player names) chain on a phone: the keyboard's OK key (`enterKeyHint="next"`) goes to the next field, and on the last one (`"done"`) closes the keyboard without starting the game.
- The game is listed on the home page only once it is playable (`available: true`).

### 2. Resume the last game or start a new one

- When a game in progress exists for the chosen options, **Resume** is the main (default) action of the setup screen, and **New game** the second one. The game passes `onResume` to `Setup` when it can resume, as `spider.component.view.tsx` and `battle.component.view.tsx` do.
- The game in progress is saved after each move, in the browser, and is resumed without the deal animation.
- A game that has not started is never saved: the first save comes with the first move. A game dealt and left before any move offers no **Resume**, and a new game replaces the saved one of the same type. The game tells its parent when it has saved (`gameSaved`), so that **Resume** is offered only for a game really kept (Spider: `moveCount > 0` or a saved position; Bataille: `hasPlayed`).
- Games are saved **per game type**: each combination of options that makes a different game (for example the number of players, or the number of cards) has its own save. Spider does this: `LocalStorageSpiderSaveAdapter` keeps one game per number of cards and of suits, under `cardgames.spider.game.<cardCount>.<suitCount>`, and `savedVariants()` tells which ones can be resumed.
- Saving goes through a service interface in the game's `src/domain/` (`<game>-save.service.ts`) and a `localStorage` adapter in its `src/save/` built on the shared `LocalStorageVariantStore` (`packages/table-kit/src/adapters/local-storage-variant-store.ts`: one key per game type, older single save moved, retry with a smaller game when full), wired in `apps/shell/src/configuration.tsx`. Without storage (private mode, storage full), the game is simply not kept and must not fail.
- The saved format carries a version number; a saved game of an older shape is migrated or ignored, never a crash (see `battle-save.adapter.ts`).
- Back from the game goes to the game's setup screen, and the game stays saved.

### 3. Cards use the shared card components

- Cards are drawn only with the components of `packages/cards/src/`; a game never draws its own cards.
  - `CompactCardView`: small compact cards, readable at small sizes (value and suit on the top line, pips as on a traditional card, figures in a frame).
  - `CardView`: the detailed SVG faces, where there is room.
  - `AnimatedCardView`: a card placed and moved on the table (see `docs/ANIMATIONS.md`).
- Cards vary by language: in French the figures show V, D, R, in English J, Q, K. This comes from the `ranks` translations and from `packages/cards/src/assets/cards/fr/` (made by `packages/cards/scripts/french-card-faces.ts`); a new game gets it for free by using these components.
- The card back is `packages/cards/src/assets/cards/back.svg` (ruby back of the "Salon vert" style).
- Screen readers get the card name from `useCardName`.

### 4. A slightly realistic effect for messy piles

- Piles are not perfectly aligned: each card of a stack is slightly rotated, the stack grows by a pixel per card, up to a few pixels.
- The tilt is the same everywhere, on the piles as for the cards in play: 3° at most on each side (`messyLevel` 6).
- Use the `messyLevel` field of `CardPlacement` (`packages/game-api/src/deck.model.ts`): `AnimatedCardView` turns it into a tilt of up to `messyLevel / 2` degrees on each side (`cardTilt` in `packages/cards/src/card-tilt.ts`), and lifts each card of a stack a little by its index. The tilt comes from the card and its stack, not from `Math.random()` nor from the index of the card: a card keeps its tilt when the screen is drawn again or when cards go under it, and the first card of a stack is tilted like the others.
- Leave room for the tilt where cards lie side by side, so that tilted cards never overlap (Bataille: `slotGaps` in `game.component.layout.ts`).
- Keep it light: the value and suit of every face-up card must stay readable.

### 5. Status line at the bottom, actions at the bottom right

- Everything the game says to the player (whose turn it is, the move counter, the hint, what to do next) goes in the status line at the bottom centre of the felt; no message elsewhere on the table.
- The game's actions (Hint, Undo…) sit in the bottom right corner, under the right thumb (in a row upright, in a column sideways).
- They are ordered from the least used to the most used: the most used one sits in the corner, on the right upright and at the bottom sideways. In code, the last child of `TableActions` is the most used action (Spider: Positions, Hint, Undo).
- Both come from the shared `TableActions` component (`packages/table-kit/src/navigation/TableActions.tsx`): `status` for the line, its children for the buttons (`btn table-action`, an icon and a label). Its `statusRef` and `actionsRef` let the game measure the room left above them, as Spider does.
- The top bar is the shared `AppBar` (`packages/table-kit/src/navigation/AppBar.tsx`): Back, title, rules and Settings, and between the rules and Settings the windows a game adds through `actions` (Spider: its records). No game actions (Hint, Undo…) in it.

### 6. Layers: what is drawn over what

- Every z-index comes from the scale of `apps/shell/src/style/variables/layers.css` (`var(--z-…)`); never write a number. A new layer is added there, at its place, with a comment saying what it holds.
- The table isolates its content (`isolation: isolate`), so that the status line, the actions, the end message, the top bar and the windows always stay over the cards. Inside the table, from the bottom up: the places of the stacks (dotted outlines), the cards, the moving cards, the sparks, the message in the middle, the dragged card. Bataille draws the outline of a pile and its marks as two elements at the same place: the outline under the cards, the marks (names, keys) inside the cards container, over the cards lying in their stacks and under a card won flying to the winner's pile (`--z-cards-…`).
- In the end message, the effects (`Fireworks`) stay behind the title, the texts and the buttons.
- A window (`Modal`) is drawn at the end of the page, so that it covers the end message and the update banner.

### 7. Animations to move cards

- Every card that changes place moves there, so that the eye can follow it: dealing, playing, a move, an undo. A card never jumps.
- The game state holds no animation flag, only where each card is; the view animates with the Web Animations API, without a library (`docs/ANIMATIONS.md`).
- Reuse what exists: `AnimatedCardView` (`packages/cards/src/AnimatedCardView.tsx`) for cards placed on a table by stack, as in Bataille, or `useCardFlight` (`packages/cards/src/useCardFlight.ts`) for cards laid out by the page, as in Spider (flight from the old place to the new one, deal from the stock).
- A resumed game appears in place, without the deal animation.

### 8. Victory and defeat screen

- The end of a game uses the shared `EndMessage` component (`packages/table-kit/src/end-message/EndMessage.tsx`), which offers Play again (same options) and Menu, and keeps the top bar usable.
- Inside it, the game puts its title and details, with the shared effects: `Fireworks` (`packages/table-kit/src/fireworks/`) for a victory, `CryingFace` (`packages/table-kit/src/crying-face/`), above the title, for a defeat against the computer.

### 9. Moves as data, ready for online play

Games are played on one device for now; online play comes later. So that a new game can then be played online without rework:

- Each move a player makes is plain serializable data: a JSON-able object (for example `{type: 'move', from, to}`), with no function, class instance or DOM reference in it.
- The rules apply a move with pure functions of the domain, `(state, move) => state`, outside the view (Spider: `moveCards`, `dealRow` in `games/spider/src/domain/spider.model.ts`; Bataille: `game.component.rules.ts` and `game.component.steps.ts`). No randomness, clock or storage inside them: the deal (or its seed) is itself data, made once at the start (Bataille: `dealPlayableGame` takes `random`).
- The same functions then run in the browser, in the tests, and later on a server; the move is what goes over the network, and a game can be rebuilt from its deal and its list of moves.
- Hidden information (the other players' hands, the stock, face-down cards) stays separable from the public state, so that a server can later send each player only what they may see.

### Also

- All texts in `apps/shell/src/locales/en` and `apps/shell/src/locales/fr`; French texts use "tu", never "vous".
- The rules of the game, in both languages, open from the book button of the top bar (setup screen and during play).
- Unit tests next to the code (Vitest), and an end-to-end test in `e2e/` for the main flow.
