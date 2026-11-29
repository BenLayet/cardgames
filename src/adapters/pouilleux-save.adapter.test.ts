import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {decodeSavedPouilleuxGame, encodeSavedPouilleuxGame, LocalStoragePouilleuxSaveAdapter} from "./pouilleux-save.adapter.ts";
import {applyMove, dealPouilleux} from "../model/pouilleux.model.ts";
import type {SavedPouilleuxGame} from "../services/pouilleux-save.service.ts";

const saved: SavedPouilleuxGame = {
    game: applyMove(dealPouilleux(3, 4), {type: "draw", index: 0}),
    seats: ["human", "human", "computer"], playerNames: [null, "Léa", null], moveCount: 1,
};

describe("saved Pouilleux game", () => {
    it("reads back a stored game", () => {
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame(saved))).toEqual(saved);
    });

    it("ignores a stored text that is not a game of this version", () => {
        expect(decodeSavedPouilleuxGame("not json")).toBeNull();
        expect(decodeSavedPouilleuxGame(JSON.stringify({...saved, version: 3}))).toBeNull();
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame({...saved, game: {...saved.game, turn: 3}}))).toBeNull();
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame({...saved, seats: ["computer", "human", "human"]}))).toBeNull();
        // a card missing from the game
        expect(decodeSavedPouilleuxGame(encodeSavedPouilleuxGame({...saved, game: {...saved.game, hands: [saved.game.hands[0].slice(1), ...saved.game.hands.slice(1)]}}))).toBeNull();
    });

    it("goes on with a game of version 1, at the start of a turn", () => {
        const game = {...saved.game, hasDrawn: undefined};
        const old = {version: 1, isSolo: true, playerNames: [null, null, null], moveCount: 4,
            game: {...game, lastDraw: {from: 1, by: 0, card: game.hands[0][0], paired: false}}};
        const read = decodeSavedPouilleuxGame(JSON.stringify(old));
        expect(read?.seats).toEqual(["human", "computer", "computer"]);
        expect(read?.game.hasDrawn).toBe(false);
        expect(read?.game.lastDraw).toEqual({from: 1, by: 0, card: game.hands[0][0]});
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

    it("keeps one game for each mix of seats", () => {
        const adapter = new LocalStoragePouilleuxSaveAdapter();
        adapter.save({seats: ["human", "computer"]}, {...saved, seats: ["human", "computer"]});
        adapter.save({seats: ["human", "human", "computer"]}, saved);
        adapter.save({seats: ["human", "computer", "computer"]}, saved);
        adapter.clear({seats: ["human", "computer", "computer"]});

        expect([...stored.keys()]).toEqual(["cardgames.pouilleux.game.hc", "cardgames.pouilleux.game.hhc"]);
        expect(adapter.savedVariants()).toEqual([{seats: ["human", "computer"]}, {seats: ["human", "human", "computer"]}]);
        expect(adapter.load({seats: ["human", "human", "computer"]})?.playerNames).toEqual([null, "Léa", null]);
        expect(adapter.load({seats: ["human", "human"]})).toBeNull();
    });

    it("moves the games of version 1 under the key of their seats", () => {
        stored.set("cardgames.pouilleux.game.solo", "{}");
        stored.set("cardgames.pouilleux.game.3", "{}");
        new LocalStoragePouilleuxSaveAdapter();
        expect([...stored.keys()].sort()).toEqual(["cardgames.pouilleux.game.hc", "cardgames.pouilleux.game.hhh"]);
    });
});
