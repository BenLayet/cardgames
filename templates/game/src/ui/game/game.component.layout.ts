import {CARD_RATIO} from "@cardgames/cards/card-size.ts";

// Where the stacks lie on the table: the stock at the top, the piles of the players in a row under it.
// Room is kept between the piles so that, tilted by up to 3°, their cards never overlap (CLAUDE.md §4).

const MAX_CARD_WIDTH = 120;
// the room between two piles, in part of the card width
const GAP = 0.3;

type Point = { x: number, y: number };
// the top left corner of each stack, in pixels from the top left corner of the table
export type TableLayout = { cardWidth: number, cardHeight: number, stock: Point, piles: Point[] };

export const tableLayout = (seatCount: number, width: number, height: number): TableLayout => {
    const cardWidth = Math.min(MAX_CARD_WIDTH, width / (seatCount * (1 + GAP) + GAP), height / (2.6 * CARD_RATIO));
    const cardHeight = cardWidth * CARD_RATIO;
    const rowWidth = seatCount * cardWidth + (seatCount - 1) * cardWidth * GAP;
    const pilesTop = height / 2 + cardHeight * 0.2;
    return {
        cardWidth,
        cardHeight,
        stock: {x: (width - cardWidth) / 2, y: Math.max(0, pilesTop - cardHeight * 1.4)},
        piles: Array.from({length: seatCount}, (_, seat) => ({x: (width - rowWidth) / 2 + seat * cardWidth * (1 + GAP), y: pilesTop})),
    };
};
