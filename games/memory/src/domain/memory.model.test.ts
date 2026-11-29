import {describe, expect, it} from "vitest";

import {applyMove, canFlip, dealMemory, isOver, isPair, isWaitingToHide, type MemoryGame, type MemoryMove, visiblePlaces, winners} from "./memory.model.ts";
import type {Card} from "@cardgames/game-api/deck.model.ts";

// a small grid with known cards: places 0 and 2 make a pair, so do 1 and 3
const game = (cards: Card[], seatCount = 2): MemoryGame => ({...dealMemory(cards.length, seatCount, 1), cards});
const play = (start: MemoryGame, moves: MemoryMove[]) => moves.reduce(applyMove, start);
const flip = (index: number): MemoryMove => ({type: "flip", index});
const HIDE: MemoryMove = {type: "hide"};

describe("memory", () => {
    it("makes a pair of two cards of the same rank and colour", () => {
        expect(isPair("7S", "7C")).toBe(true);
        expect(isPair("QH", "QD")).toBe(true);
        expect(isPair("7S", "7H")).toBe(false);
        expect(isPair("7S", "8S")).toBe(false);
        expect(isPair("7S", "7S")).toBe(false);
    });

    it("deals the same grid from the same seed, every card face down", () => {
        const dealt = dealMemory(16, 2, 42);
        expect(dealMemory(16, 2, 42)).toEqual(dealt);
        expect(dealt.cards).toHaveLength(16);
        expect(new Set(dealt.cards).size).toBe(16);
        expect(visiblePlaces(dealt).every(place => place.card === null)).toBe(true);
        expect(dealt.pairs).toEqual([0, 0]);
    });

    it("keeps a pair for the player, who plays again", () => {
        const after = play(game(["7S", "8H", "7C", "8D"]), [flip(0), flip(2)]);
        expect(after.owners).toEqual([0, null, 0, null]);
        expect(after.pairs).toEqual([1, 0]);
        expect(after.attempts).toEqual([1, 0]);
        expect(after.turn).toBe(0);
        expect(after.flipped).toEqual([]);
    });

    it("waits for two cards that do not match to be turned back, then the next player plays", () => {
        const shown = play(game(["7S", "8H", "7C", "8D"]), [flip(0), flip(1)]);
        expect(isWaitingToHide(shown)).toBe(true);
        expect(canFlip(shown, 2)).toBe(false);
        expect(visiblePlaces(shown).map(place => place.card)).toEqual(["7S", "8H", null, null]);

        const hidden = applyMove(shown, HIDE);
        expect(hidden.flipped).toEqual([]);
        expect(hidden.turn).toBe(1);
        expect(hidden.seen).toEqual([true, true, false, false]);
    });

    it("ignores a move that the rules do not allow, without changing the game", () => {
        const start = game(["7S", "8H", "7C", "8D"]);
        expect(applyMove(start, HIDE)).toBe(start);
        const one = applyMove(start, flip(0));
        expect(applyMove(one, flip(0))).toBe(one);
        expect(applyMove(one, flip(9))).toBe(one);
    });

    it("ends once every pair is found, won by the players with the most pairs", () => {
        const start = game(["7S", "8H", "7C", "8D"]);
        const ended = play(start, [flip(0), flip(1), HIDE, flip(0), flip(2), flip(1), flip(3)]);
        expect(isOver(ended)).toBe(true);
        expect(ended.pairs).toEqual([0, 2]);
        expect(winners(ended)).toEqual([1]);
        expect(canFlip(ended, 0)).toBe(false);

        const tied = play(game(["7S", "8H", "7C", "8D", "9S", "9C", "TH", "TD"]), [
            flip(0), flip(2), flip(1), flip(4), HIDE,
            flip(1), flip(6), HIDE,
            flip(1), flip(3), flip(4), flip(6), HIDE,
            flip(4), flip(5), flip(6), flip(7),
        ]);
        expect(tied.pairs).toEqual([2, 2]);
        expect(isOver(tied)).toBe(true);
        expect(winners(tied)).toEqual([0, 1]);
    });

    it("counts the attempts of a player alone", () => {
        const ended = play(game(["7S", "8H", "7C", "8D"], 1), [flip(0), flip(1), HIDE, flip(0), flip(2), flip(1), flip(3)]);
        expect(ended.turn).toBe(0);
        expect(ended.attempts).toEqual([3]);
        expect(winners(ended)).toEqual([0]);
    });

    it("is plain data: a game and its moves go through JSON unchanged", () => {
        const after = play(dealMemory(24, 3, 7), [flip(0), flip(5)]);
        expect(JSON.parse(JSON.stringify(after))).toEqual(after);
    });
});
