# @cardgames/cards

The card components every game draws its cards with (CLAUDE.md §3, §4, §7).

- `CardView.tsx`: the detailed SVG faces; `CompactCardView.tsx`: small cards that stay readable.
- `AnimatedCardView.tsx`: a card placed in a stack of a table and moved with the Web Animations API
  (`docs/ANIMATIONS.md`); `card-tilt.ts`: the tilt of messy piles; `card-size.ts`, `card-motion.ts`.
- `useCardFlight.ts`: cards laid out by the page fly from their old place to the new one (Spider).
- `useCardName.ts`: the name of a card for screen readers.
- `src/assets/cards/`: the faces and the back; `fr/` is made by `scripts/french-card-faces.ts`
  (`node packages/cards/scripts/french-card-faces.ts`).

Run its tests with `pnpm --filter @cardgames/cards test`, its lint with `pnpm --filter @cardgames/cards lint`.
