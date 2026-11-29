import {describe, expect, it} from "vitest";

import {eightsLayout, LABEL_HEIGHT} from "./game.component.layout.ts";

describe("Huit américain table", () => {
    it.each([[390, 600, 2, 7], [390, 600, 6, 12], [1200, 700, 4, 5], [700, 360, 3, 20]])(
        "keeps every card of a %i × %i table with %i players inside it, the rows apart", (width, height, seats, handLength) => {
            const layout = eightsLayout(width, height, seats, 0, handLength);
            const {cardWidth: w, cardHeight: h} = layout;
            const points = [...layout.opponents.map(o => o.at), layout.stock, layout.discard, ...layout.hand];
            points.forEach(({x, y}) => {
                expect(x - w / 2).toBeGreaterThanOrEqual(0);
                expect(x + w / 2).toBeLessThanOrEqual(width);
                expect(y - h / 2).toBeGreaterThanOrEqual(0);
                expect(y + h / 2).toBeLessThanOrEqual(height);
            });
            // the middle row lies between the names of the top row and the hand
            expect(layout.stock.y - h / 2).toBeGreaterThan(layout.opponents[0].at.y + h / 2 + LABEL_HEIGHT - 1);
            expect(layout.stock.y + h / 2).toBeLessThan(layout.hand[0].y - h / 2);
            // the hands of the top row do not overlap
            layout.opponents.slice(1).forEach((o, index) => expect(o.at.x - layout.opponents[index].at.x).toBeGreaterThan(w));
        });

    it("places the other players from the next one on", () => {
        expect(eightsLayout(800, 600, 4, 2, 5).opponents.map(o => o.seat)).toEqual([3, 0, 1]);
    });
});
