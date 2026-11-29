import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {decodeSavedPouilleuxGame, encodeSavedPouilleuxGame, LocalStoragePouilleuxSaveAdapter} from "./pouilleux-save.adapter.ts";
import {applyMove, dealPouilleux} from "../model/pouilleux.model.ts";
import type {SavedPouilleuxGame} from "../services/pouilleux-save.service.ts";

const saved: SavedPouilleuxGame = {
    game: applyMove(dealPouilleux(3, 4), {type: "draw", index: 0}),
    isSolo: false, playerNames: [null, "Léa", "Tom"], moveCount: 1,
};

describe("saved Pouilleux game", () => {
    it("reads back a stored game", () => {
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame(saved))).toEqual(saved);
    });

    it("ignores a stored text that is not a game of this version", () => {
        expect(decodeSavedPouilleuxGame("not json")).toBeNull();
        expect(decodeSavedPouilleuxGame(JSON.stringify({...saved, version: 2}))).toBeNull();
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame({...saved, game: {...saved.game, turn: 3}}))).toBeNull();
        // a card missing from the game
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame({...saved, game: {...saved.game, hands: [saved.game.hands[0].slice(1), ...saved.game.hands.slice(1)]}}))).toBeNull();
    });
});

describe("saved Pouilleux games in the browser", () => {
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
        const adapter = new LocalStoragePouilleuxSaveAdapter();
        adapter.save({players: "solo"}, {...saved, isSolo: true});
        adapter.save({players: 3}, saved);
        adapter.save({players: 4}, saved);
        adapter.clear({players: 4});

        expect([...stored.keys()]).toEqual(["cardgames.pouilleux.game.solo", "cardgames.pouilleux.game.3"]);
        expect(adapter.savedVariants()).toEqual([{players: "solo"}, {players: 3}]);
        expect(adapter.load({players: "solo"})?.isSolo).toBe(true);
        expect(adapter.load({players: 2})).toBeNull();
    });
});
