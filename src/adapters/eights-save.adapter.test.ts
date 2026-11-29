import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {decodeSavedEightsGame, encodeSavedEightsGame, LocalStorageEightsSaveAdapter} from "./eights-save.adapter.ts";
import {applyMove, dealEights, playableCards} from "../model/eights.model.ts";
import type {SavedEightsGame} from "../services/eights-save.service.ts";

const dealt = dealEights(3, 4);
const first = playableCards(dealt).at(0);
const saved: SavedEightsGame = {
    game: first === undefined ? applyMove(dealt, {type: "draw"}) : applyMove(dealt, {type: "play", card: first, ...(first.startsWith("8") ? {suit: "S"} : {})}),
    isSolo: false, playerNames: [null, "Léa", "Tom"], moveCount: 1,
};

describe("saved Huit américain game", () => {
    it("reads back a stored game", () => {
        expect(decodeSavedEightsGame(encodeSavedEightsGame(saved))).toEqual(saved);
    });

    it("ignores a stored text that is not a game of this version", () => {
        expect(decodeSavedEightsGame("not json")).toBeNull();
        expect(decodeSavedEightsGame(JSON.stringify({...saved, version: 2}))).toBeNull();
        expect(decodeSavedEightsGame(encodeSavedEightsGame({...saved, game: {...saved.game, turn: 3}}))).toBeNull();
        // a card missing from the game
        expect(decodeSavedEightsGame(encodeSavedEightsGame({...saved, game: {...saved.game, stock: saved.game.stock.slice(1)}}))).toBeNull();
    });
});

describe("saved Huit américain games in the browser", () => {
    let stored: Map<string, string>;
    beforeEach(() => {
        stored = new Map();
        vi.stubGlobal("localStorage", {
            getItem: (key: string) => stored.get(key) ?? null,
            setItem: (key: string, value: string) => stored.set(key, value),
            removeItem: (key: string) => stored.delete(key),
            key: (index: number) => [...stored.keys()][index] ?? null,
            get length() {
                return stored.size;
            },
        });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("keeps one game for each kind of game", () => {
        const adapter = new LocalStorageEightsSaveAdapter();
        adapter.save({players: "solo"}, {...saved, isSolo: true});
        adapter.save({players: 3}, saved);
        adapter.save({players: 4}, saved);
        adapter.clear({players: 4});

        expect([...stored.keys()]).toEqual(["cardgames.eights.game.solo", "cardgames.eights.game.3"]);
        expect(adapter.savedVariants()).toEqual([{players: "solo"}, {players: 3}]);
        expect(adapter.load({players: "solo"})?.isSolo).toBe(true);
        expect(adapter.load({players: 2})).toBeNull();
    });
});
