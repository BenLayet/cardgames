import {CARD_RATIO} from "@cardgames/cards/card-size.ts";

// Where the places of a Memory grid lie on the table: the number of columns that gives the largest cards,
// the grid centred on the table. Room is kept between the cards so that, tilted by up to 3°, they never overlap.

// the room between two cards, in part of the card width, and at least a few pixels
const GAP = 0.14;
const MIN_GAP_PX = 6;
// a card no larger than this, so that a small grid on a large screen does not look like a poster
const MAX_CARD_WIDTH = 150;

type Point = { x: number, y: number };
// places: the centre of each place, in pixels from the top left corner of the table
export type GridLayout = { columns: number, rows: number, cardWidth: number, cardHeight: number, places: Point[] };

const gapOf = (cardWidth: number) => Math.max(MIN_GAP_PX, cardWidth * GAP);
// the widest card that fits a grid of this many columns and rows
const cardWidthFor = (columns: number, rows: number, width: number, height: number) => {
    // each card takes its width and a gap across, its height and a gap down: the gap is solved at its share of the card,
    // then checked against its minimum
    const across = width / (columns * (1 + GAP));
    const down = height / (rows * (CARD_RATIO + GAP));
    const cardWidth = Math.min(across, down, MAX_CARD_WIDTH);
    if (gapOf(cardWidth) === cardWidth * GAP) return cardWidth;
    return Math.min((width / columns) - MIN_GAP_PX, (height / rows - MIN_GAP_PX) / CARD_RATIO, MAX_CARD_WIDTH);
};

export const gridLayout = (placeCount: number, width: number, height: number): GridLayout => {
    let best = {columns: 1, rows: placeCount, cardWidth: 0};
    for (let columns = 1; columns <= placeCount; columns++) {
        const rows = Math.ceil(placeCount / columns);
        // a column count that leaves a whole row empty is no better than a smaller one
        if (columns > 1 && Math.ceil(placeCount / (columns - 1)) === rows) continue;
        const cardWidth = cardWidthFor(columns, rows, width, height);
        if (cardWidth > best.cardWidth) best = {columns, rows, cardWidth};
    }
    const cardWidth = Math.max(best.cardWidth, 1);
    const cardHeight = cardWidth * CARD_RATIO;
    const gap = gapOf(cardWidth);
    const stepX = cardWidth + gap;
    const stepY = cardHeight + gap;
    const left = (width - best.columns * stepX + gap) / 2 + cardWidth / 2;
    const top = (height - best.rows * stepY + gap) / 2 + cardHeight / 2;
    // the last row, when it is not full, is centred as well
    const places = Array.from({length: placeCount}, (_, index) => {
        const row = Math.floor(index / best.columns);
        const column = index % best.columns;
        const inRow = Math.min(best.columns, placeCount - row * best.columns);
        return {x: left + column * stepX + (best.columns - inRow) * stepX / 2, y: top + row * stepY};
    });
    return {columns: best.columns, rows: best.rows, cardWidth, cardHeight, places};
};
