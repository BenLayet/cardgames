import {describe, expect, it} from "vitest";

import {decodeSaved__Name__Game, encodeSaved__Name__Game} from "./__folder__-save.adapter.ts";
import {applyMove, deal__Name__} from "../domain/__folder__.model.ts";

describe("__English__ saves", () => {
    it("reads back a saved game", () => {
        const saved = {game: applyMove(deal__Name__(2, 4), {type: "draw"}), seed: 4, playerNames: ["Ada", null], moveCount: 1};
        expect(decodeSaved__Name__Game(encodeSaved__Name__Game(saved))).toEqual(saved);
    });

    it("ignores a game of another version or shape", () => {
        expect(decodeSaved__Name__Game(JSON.stringify({version: 0}))).toBeNull();
        expect(decodeSaved__Name__Game("not json")).toBeNull();
    });
});
