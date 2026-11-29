import {CARD_RATIO} from "@cardgames/cards/card-size.ts";

// Where the cards of a Huit américain table lie: the hands of the other players in a row at the top, in turn order,
// the stock and the discard pile in the middle, and the hand of the player at the bottom, spread so that every card
// can be touched. The cards are as large as the three rows and the widest row allow.

type Point = { x: number, y: number };
export type EightsLayout = {
    cardWidth: number, cardHeight: number,
    // the other players, from the next one on, each with the centre of their hand
    opponents: { seat: number, at: Point }[],
    stock: Point, discard: Point,
    // the centre of each card of the hand at the bottom, from the left
    hand: Point[],
    // how much of each card of the hand shows before the next one covers it
    handStep: number,
    // the widest a name of the top row can be without touching the next one
    labelWidth: number,
};

const MARGIN = 8;
// room under a hand of the top row for the name of its player
export const LABEL_HEIGHT = 24;
const MAX_CARD_WIDTH = 120;
const MIN_CARD_WIDTH = 30;

export const eightsLayout = (width: number, height: number, seatCount: number, viewer: number, handLength: number): EightsLayout => {
    const opponentSeats = Array.from({length: seatCount - 1}, (_, index) => (viewer + 1 + index) % seatCount);
    // three rows of cards, with a margin and a label; the top row of hands side by side, apart by a third of a card
    const byHeight = (height - 4 * MARGIN - LABEL_HEIGHT) / (3.4 * CARD_RATIO);
    const byWidth = (width - 2 * MARGIN) / (Math.max(opponentSeats.length, 2) * 1.35);
    const cardWidth = Math.max(MIN_CARD_WIDTH, Math.min(byHeight, byWidth, MAX_CARD_WIDTH));
    const cardHeight = cardWidth * CARD_RATIO;
    const topY = MARGIN + cardHeight / 2;
    const handY = height - MARGIN - cardHeight / 2;
    const middleY = (topY + cardHeight / 2 + LABEL_HEIGHT + handY - cardHeight / 2) / 2;
    const opponents = opponentSeats.map((seat, index) => ({seat, at: {x: width * (index + 1) / (opponentSeats.length + 1), y: topY}}));
    // the cards of the hand overlap only when they do not fit side by side, a little apart for their tilt
    const handStep = handLength <= 1 ? 0 : Math.min(cardWidth * 1.1, (width - 2 * MARGIN - cardWidth) / (handLength - 1));
    const handLeft = width / 2 - handStep * (handLength - 1) / 2;
    return {
        cardWidth, cardHeight, opponents,
        stock: {x: width / 2 - cardWidth * 0.7, y: middleY},
        discard: {x: width / 2 + cardWidth * 0.7, y: middleY},
        hand: Array.from({length: handLength}, (_, index) => ({x: handLeft + index * handStep, y: handY})),
        handStep,
        labelWidth: width / (opponentSeats.length + 1) - MARGIN,
    };
};
