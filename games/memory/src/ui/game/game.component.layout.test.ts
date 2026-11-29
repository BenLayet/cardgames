import {describe, expect, it} from "vitest";

import {gridLayout} from "./game.component.layout.ts";

const TILT = 3 * Math.PI / 180;
// the box of a card tilted by the largest angle, around its centre
const tiltedBox = ({x, y}: { x: number, y: number }, width: number, height: number) => {
    const halfWidth = (width * Math.cos(TILT) + height * Math.sin(TILT)) / 2;
    const halfHeight = (height * Math.cos(TILT) + width * Math.sin(TILT)) / 2;
    return {left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight};
};

describe("Memory grid", () => {
    it.each([
        [16, 390, 600], [24, 390, 600], [36, 390, 600], [52, 390, 600],
        [16, 1200, 700], [52, 1200, 700], [52, 700, 360],
    ])("lays %i cards on a table of %i × %i without overlap, inside the table", (count, width, height) => {
        const layout = gridLayout(count, width, height);
        expect(layout.places).toHaveLength(count);
        const boxes = layout.places.map(place => tiltedBox(place, layout.cardWidth, layout.cardHeight));
        boxes.forEach((box, index) => {
            expect(box.left).toBeGreaterThanOrEqual(-1);
            expect(box.right).toBeLessThanOrEqual(width + 1);
            expect(box.top).toBeGreaterThanOrEqual(-1);
            expect(box.bottom).toBeLessThanOrEqual(height + 1);
            boxes.slice(index + 1).forEach(other => {
                const overlaps = box.left < other.right && other.left < box.right && box.top < other.bottom && other.top < box.bottom;
                expect(overlaps).toBe(false);
            });
        });
    });

    it("lays more columns than rows on a wide table, more rows on an upright one", () => {
        const wide = gridLayout(24, 1200, 600);
        const upright = gridLayout(24, 400, 700);
        expect(wide.columns).toBeGreaterThan(wide.rows);
        expect(upright.rows).toBeGreaterThan(upright.columns);
    });
});
