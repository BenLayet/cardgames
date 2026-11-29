import {eightsLayout, type EightsLayout} from "../../eights/game/game.component.layout.ts";

// Where the cards of a Pouilleux table lie: the same rows as Huit américain (the hands of the others at the top,
// the hand of the player at the bottom), with, in the middle, the pairs laid down on the left and the hand to draw from
// spread on their right, face down, so that each of its cards can be touched.

type Point = { x: number, y: number };
export type PouilleuxLayout = Omit<EightsLayout, "stock" | "discard"> & {
    pairs: Point,
    // the centre of each card of the hand to draw from, from the left
    drawFrom: Point[],
    drawStep: number,
};

const MARGIN = 8;

export const pouilleuxLayout = (width: number, height: number, seatCount: number, viewer: number, handLength: number, drawLength: number): PouilleuxLayout => {
    const {stock, discard, ...rows} = eightsLayout(width, height, seatCount, viewer, handLength);
    const y = (stock.y + discard.y) / 2;
    const {cardWidth} = rows;
    const pairs = {x: MARGIN + cardWidth / 2, y};
    // the hand to draw from, between the pairs and the right edge, centred there when it is short
    const left = pairs.x + cardWidth * 1.3;
    const room = width - MARGIN - cardWidth / 2 - left;
    const drawStep = drawLength <= 1 ? 0 : Math.min(cardWidth * 1.1, room / (drawLength - 1));
    const start = left + (room - drawStep * (drawLength - 1)) / 2;
    return {...rows, pairs, drawFrom: Array.from({length: drawLength}, (_, index) => ({x: start + index * drawStep, y})), drawStep};
};
