import {describe, expect, it} from "vitest";

import {pouilleuxLayout} from "./game.component.layout.ts";

describe("Pouilleux table", () => {
    it.each([[390, 600, 2, 12, 13], [390, 600, 6, 8, 9], [1200, 700, 3, 17, 1]])(
        "keeps the pairs and the hand to draw from of a %i × %i table with %i players inside it, side by side", (width, height, seats, handLength, drawLength) => {
            const layout = pouilleuxLayout(width, height, seats, 0, handLength, drawLength);
            const {cardWidth: w} = layout;
            [layout.pairs, ...layout.drawFrom].forEach(({x}) => {
                expect(x - w / 2).toBeGreaterThanOrEqual(0);
                expect(x + w / 2).toBeLessThanOrEqual(width);
            });
            expect(layout.drawFrom[0].x - w / 2).toBeGreaterThan(layout.pairs.x + w / 2);
        });
});
