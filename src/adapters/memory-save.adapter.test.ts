import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {decodeSavedMemoryGame, encodeSavedMemoryGame, LocalStorageMemorySaveAdapter} from "./memory-save.adapter.ts";
import {applyMove, dealMemory} from "../model/memory.model.ts";
import type {SavedMemoryGame} from "../services/memory-save.service.ts";

const saved: SavedMemoryGame = {
    game: applyMove(dealMemory(16, 3, 5), {type: "flip", index: 4}),
    seed: 5, isSolo: false, playerNames: [null, "Léa", "Tom"], moveCount: 1,
};

describe("saved Memory game", () => {
    it("reads back a stored game", () => {
        expect(decodeSavedMemoryGame(encodeSavedMemoryGame(saved))).toEqual(saved);
    });

    it("ignores a stored text that is not a game of this version", () => {
        expect(decodeSavedMemoryGame("not json")).toBeNull();
        expect(decodeSavedMemoryGame(JSON.stringify({...saved, version: 2}))).toBeNull();
        expect(decodeSavedMemoryGame(encodeSavedMemoryGame({...saved, game: {...saved.game, turn: 3}}))).toBeNull();
        expect(decodeSavedMemoryGame(encodeSavedMemoryGame({...saved, game: {...saved.game, cards: ["XX", ...saved.game.cards.slice(1)]}} as unknown as SavedMemoryGame))).toBeNull();
        expect(decodeSavedMemoryGame(encodeSavedMemoryGame({...saved, game: {...saved.game, flipped: [99]}}))).toBeNull();
    });
});

describe("saved Memory games in the browser", () => {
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
        const adapter = new LocalStorageMemorySaveAdapter();
        adapter.save({players: "solo", cardCount: 16}, {...saved, isSolo: true});
        adapter.save({players: 3, cardCount: 16}, saved);
        adapter.save({players: 3, cardCount: 52}, saved);
        adapter.clear({players: 3, cardCount: 52});

        expect([...stored.keys()]).toEqual(["cardgames.memory.game.solo.16", "cardgames.memory.game.3.16"]);
        expect(adapter.savedVariants()).toEqual([{players: "solo", cardCount: 16}, {players: 3, cardCount: 16}]);
        expect(adapter.load({players: "solo", cardCount: 16})?.isSolo).toBe(true);
        expect(adapter.load({players: 2, cardCount: 16})).toBeNull();
    });

    it("keeps nothing without storage, without failing", () => {
        vi.stubGlobal("localStorage", undefined);
        const adapter = new LocalStorageMemorySaveAdapter();
        adapter.save({players: "solo", cardCount: 16}, saved);
        expect(adapter.load({players: "solo", cardCount: 16})).toBeNull();
        expect(adapter.savedVariants()).toEqual([]);
    });
});
