import {eightsLayout, type EightsLayout, LABEL_HEIGHT} from "@cardgames/table-kit/hand-table/hand-table.layout.ts";

// Where the cards of a Pouilleux table lie: the same rows as Huit américain (the hands of the others at the top,
// the hand of the player at the bottom), with, in the middle, the pairs laid down on the left and, over the whole
// width, the hand to draw from held open in a fan, face down, so that each of its cards can be touched.

type Point = { x: number, y: number };
export type FanCard = Point & { angle: number };
export type PouilleuxLayout = Omit<EightsLayout, "stock" | "discard"> & {
    pairs: Point,
    // the centre and the turn of each card of the fan, from the left
    drawFrom: FanCard[],
    // how far a card of the hand stands out of it: the card just drawn
    standOut: number,
};

const MARGIN = 8;
// the turn from one card of the fan to the next, at most, and the widest the fan opens on each side
const MAX_STEP_DEGREES = 12;
const MAX_HALF_SPREAD_DEGREES = 65;
const toRadians = (degrees: number) => degrees * Math.PI / 180;

// The cards of a fan turn around a point a little above their bottom, as in a hand held open: each card shows
// the top of its back on the left of the next one. The fan opens as wide as the room allows
export const fanLayout = (centre: Point, room: number, cardWidth: number, cardHeight: number, count: number): FanCard[] => {
    if (count <= 0) return [];
    if (count === 1) return [{...centre, angle: 0}];
    // from the centre of a card to the point it turns around
    const radius = cardHeight * 0.4;
    // how wide the fan is when it opens by this angle on each side
    const widthOf = (half: number) => 2 * (radius + cardHeight / 2) * Math.sin(half) + cardWidth * Math.cos(half);
    let half = toRadians(Math.min(MAX_HALF_SPREAD_DEGREES, MAX_STEP_DEGREES * (count - 1) / 2));
    while (half > 0 && widthOf(half) > room) half -= toRadians(0.5);
    half = Math.max(half, 0);
    const step = 2 * half / (count - 1);
    // the fan is lifted by half of how far its outer cards go down, so that it stays centred on its row
    const sag = radius * (1 - Math.cos(half));
    return Array.from({length: count}, (_, index) => {
        const angle = step * index - half;
        return {
            x: centre.x + radius * Math.sin(angle),
            y: centre.y - sag / 2 + radius * (1 - Math.cos(angle)),
            angle: angle * 180 / Math.PI,
        };
    });
};

export const pouilleuxLayout = (width: number, height: number, seatCount: number, viewer: number, handLength: number, drawLength: number): PouilleuxLayout => {
    const {stock, discard, ...rows} = eightsLayout(width, height, seatCount, viewer, handLength);
    const y = (stock.y + discard.y) / 2;
    const {cardWidth, cardHeight} = rows;
    const pairs = {x: MARGIN + cardWidth / 2, y};
    // the fan, across the whole table: during the draw it may cover the pairs
    const room = width - 2 * MARGIN;
    const fan = fanLayout({x: width / 2, y}, room, cardWidth, cardHeight, drawLength);
    // its turned cards reach higher and lower than a row: the fan is centred between the names of the top row
    // (on two lines when they are narrow) and the hand at the bottom
    const top = (rows.opponents[0]?.at.y ?? 0) + cardHeight / 2 + LABEL_HEIGHT * 1.8;
    const bottom = height - MARGIN - cardHeight;
    const reach = (card: FanCard, sign: number) => {
        const turn = card.angle * Math.PI / 180;
        return card.y + sign * (cardHeight / 2 * Math.cos(turn) + cardWidth / 2 * Math.abs(Math.sin(turn)));
    };
    const fanTop = Math.min(...fan.map(card => reach(card, -1)));
    const fanBottom = Math.max(...fan.map(card => reach(card, 1)));
    const shift = fan.length === 0 ? 0 : (top + bottom) / 2 - (fanTop + fanBottom) / 2;
    return {...rows, pairs, drawFrom: fan.map(card => ({...card, y: card.y + shift})), standOut: cardHeight * 0.22};
};
