import {describe, expect, it} from "vitest";

import {tableLayout} from "./game.component.layout.ts";

describe("__English__ table layout", () => {
    it("lays the piles side by side without overlap, inside the table", () => {
        const {cardWidth, piles, stock} = tableLayout(4, 360, 500);
        piles.slice(1).forEach((pile, seat) => {
            expect(pile.x - piles[seat].x).toBeGreaterThan(cardWidth);
        });
        expect(piles[0].x).toBeGreaterThanOrEqual(0);
        expect(piles[3].x + cardWidth).toBeLessThanOrEqual(360);
        expect(stock.y).toBeGreaterThanOrEqual(0);
    });
});
