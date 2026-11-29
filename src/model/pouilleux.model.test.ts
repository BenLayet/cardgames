import {describe, expect, it} from "vitest";

import {applyMove, computerMove, dealPouilleux, isOver, isPair, isValidMove, POUILLEUX, type PouilleuxGame, target, viewOf, withoutPairs} from "./pouilleux.model.ts";
import {seededRandom} from "./deck.model.ts";

const game = (hands: PouilleuxGame["hands"], turn = 0): PouilleuxGame =>
    ({hands, pairs: hands.map(() => []), turn, lastDraw: null, loser: null, seed: 1, draws: 0});

describe("pouilleux", () => {
    it("pairs two cards of the same rank and colour", () => {
        expect(isPair("7S", "7C")).toBe(true);
        expect(isPair("7S", "7H")).toBe(false);
        expect(withoutPairs(["7S", "QH", "7C", "QD", "QS", "2H"])).toEqual({hand: ["QS", "2H"], pairs: ["7S", "7C", "QH", "QD"]});
    });

    it("deals 51 cards to every player, without the jack of clubs, each hand without pairs", () => {
        const dealt = dealPouilleux(3, 5);
        const all = [...dealt.hands.flat(), ...dealt.pairs.flat()];
        expect(all).toHaveLength(51);
        expect(all).not.toContain("JC");
        expect(dealt.hands.flat()).toContain(POUILLEUX);
        dealt.hands.forEach(hand => expect(withoutPairs(hand).pairs).toEqual([]));
        expect(dealPouilleux(3, 5)).toEqual(dealt);
    });

    it("draws a card from the next player, laying it down with its pair", () => {
        const start = game([["7S", "KH"], ["7C", "2D"], ["QS"]]);
        expect(target(start)).toBe(1);
        const after = applyMove(start, {type: "draw", index: 0});
        expect(after.hands[0]).toEqual(["KH"]);
        expect(after.pairs[0]).toEqual(["7S", "7C"]);
        expect(after.hands[1]).toEqual(["2D"]);
        expect(after.lastDraw).toEqual({from: 1, by: 0, card: "7C", paired: true});
        expect(after.turn).toBe(1);
    });

    it("skips the players without cards, who are out of the game", () => {
        const start = game([["7S"], [], ["7C", "2H"], ["2D", POUILLEUX]]);
        expect(target(start)).toBe(2);
        const after = applyMove(start, {type: "draw", index: 0});
        // the first player laid their last card down: out of the game, as the second one
        expect(after.hands[0]).toEqual([]);
        expect(after.turn).toBe(2);
    });

    it("ends with the player left with the jack of spades", () => {
        const start = game([["7S"], ["7C", POUILLEUX]]);
        const after = applyMove(start, {type: "draw", index: 0});
        expect(isOver(after)).toBe(true);
        expect(after.loser).toBe(1);
        expect(isValidMove(after, {type: "draw", index: 0})).toBe(false);
    });

    it("ignores a draw of a place that does not exist", () => {
        const start = game([["7S"], ["7C", POUILLEUX]]);
        expect(applyMove(start, {type: "draw", index: 2})).toBe(start);
    });

    it("shows a player their hand, and a card drawn only to the two players concerned", () => {
        const after = applyMove(game([["7S", "KH"], ["2C", "2D"], ["QS"]]), {type: "draw", index: 0});
        expect(viewOf(after, 0).lastDraw?.card).toBe("2C");
        expect(viewOf(after, 1).lastDraw?.card).toBe("2C");
        expect(viewOf(after, 2).lastDraw?.card).toBeNull();
        expect(JSON.stringify(viewOf(after, 2))).not.toContain("KH");
    });

    it("always ends: computers play whole games from any deal, every pair laid but the jack of spades", () => {
        for (let seed = 0; seed < 40; seed++) {
            let current = dealPouilleux(seed % 5 + 2, seed);
            const random = seededRandom(seed);
            for (let moves = 0; moves < 500 && !isOver(current); moves++) {
                const move = computerMove(viewOf(current, current.turn), random);
                expect(isValidMove(current, move)).toBe(true);
                current = applyMove(current, move);
            }
            expect(current.loser).not.toBeNull();
            expect(current.hands[current.loser ?? 0]).toEqual([POUILLEUX]);
        }
    });
});
