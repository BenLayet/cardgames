import {describe, expect, it} from "vitest";

import {fanLayout, pouilleuxLayout} from "./game.component.layout.ts";

describe("Pouilleux table", () => {
    it.each([[390, 600, 2, 12, 25], [390, 600, 6, 8, 9], [1200, 700, 3, 17, 1], [1200, 700, 4, 13, 13]])(
        "keeps the pairs and the fan to draw from of a %i × %i table with %i players inside it, side by side", (width, height, seats, handLength, drawLength) => {
            const layout = pouilleuxLayout(width, height, seats, 0, handLength, drawLength);
            const {cardWidth: w} = layout;
            expect(layout.pairs.x - w / 2).toBeGreaterThanOrEqual(0);
            layout.drawFrom.forEach(({x}) => {
                expect(x - w / 2).toBeGreaterThanOrEqual(0);
                expect(x + w / 2).toBeLessThanOrEqual(width);
            });
            expect(layout.drawFrom).toHaveLength(drawLength);
        });

    it("opens a fan around its middle, each card turned a little more than the one on its left", () => {
        const fan = fanLayout({x: 200, y: 100}, 300, 60, 84, 7);
        expect(fan[3].angle).toBe(0);
        expect(fan[3].x).toBeCloseTo(200);
        fan.slice(1).forEach((card, index) => {
            expect(card.angle).toBeGreaterThan(fan[index].angle);
            expect(card.x).toBeGreaterThan(fan[index].x);
        });
        expect(fan[0].y).toBeCloseTo(fan[6].y);
    });
});
