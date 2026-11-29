import {describe, expect, it} from "vitest";

import {applyMove, computerMove, dealPouilleux, findPair, isOver, isPair, isValidMove, POUILLEUX, type PouilleuxGame, target, viewOf} from "./pouilleux.model.ts";
import {seededRandom} from "@cardgames/game-api/deck.model.ts";

const game = (hands: PouilleuxGame["hands"], turn = 0, hasDrawn = false): PouilleuxGame =>
    ({hands, pairs: hands.map(() => []), turn, hasDrawn, lastDraw: null, loser: null, seed: 1, draws: 0});

describe("pouilleux", () => {
    it("pairs two cards of the same rank and colour", () => {
        expect(isPair("7S", "7C")).toBe(true);
        expect(isPair("7S", "7H")).toBe(false);
        expect(findPair(["7S", "QH", "7H", "QD"])).toEqual(["QH", "QD"]);
        expect(findPair(["7S", "7H"])).toBeNull();
    });

    it("deals 51 cards to every player, without the jack of clubs, the pairs left in the hands", () => {
        const dealt = dealPouilleux(3, 5);
        const all = dealt.hands.flat();
        expect(all).toHaveLength(51);
        expect(all).not.toContain("JC");
        expect(all).toContain(POUILLEUX);
        expect(dealt.pairs).toEqual([[], [], []]);
        expect(dealt.hands.some(hand => findPair(hand) !== null)).toBe(true);
        expect(dealPouilleux(3, 5)).toEqual(dealt);
    });

    it("draws a card from the next player into the hand, without laying anything", () => {
        const start = game([["7S", "KH"], ["7C", "2D"], ["QS"]]);
        expect(target(start)).toBe(1);
        const after = applyMove(start, {type: "draw", index: 0});
        expect([...after.hands[0]].sort()).toEqual(["7C", "7S", "KH"]);
        expect(after.pairs[0]).toEqual([]);
        expect(after.hands[1]).toEqual(["2D"]);
        expect(after.lastDraw).toEqual({from: 1, by: 0, card: "7C"});
        expect(after.turn).toBe(0);
        expect(after.hasDrawn).toBe(true);
        // a single card per turn
        expect(isValidMove(after, {type: "draw", index: 0})).toBe(false);
    });

    it("lays a pair of the hand, refuses two cards that do not make one, and ends the turn after the draw only", () => {
        const start = game([["7S", "7C", "7H"], ["2D", "3D"]]);
        expect(isValidMove(start, {type: "pair", seat: 0, cards: ["7S", "7H"]})).toBe(false);
        expect(isValidMove(start, {type: "pair", seat: 0, cards: ["7S", "2D"]})).toBe(false);
        expect(isValidMove(start, {type: "endTurn"})).toBe(false);
        const laid = applyMove(start, {type: "pair", seat: 0, cards: ["7S", "7C"]});
        expect(laid.hands[0]).toEqual(["7H"]);
        expect(laid.pairs[0]).toEqual(["7S", "7C"]);
        const drawn = applyMove(laid, {type: "draw", index: 1});
        const passed = applyMove(drawn, {type: "endTurn"});
        expect(passed.turn).toBe(1);
        expect(passed.hasDrawn).toBe(false);
    });

    it("lets a player lay a pair out of turn", () => {
        const start = game([["2D", "3D"], ["7S", "7C", "KH"], ["QS", "QC"]]);
        const after = applyMove(start, {type: "pair", seat: 2, cards: ["QS", "QC"]});
        expect(after.hands[2]).toEqual([]);
        expect(after.turn).toBe(0);
        // the third player is out: the first one now draws from the second
        expect(target(after)).toBe(1);
    });

    it("skips the players without cards, and passes the turn of a player who lays their last cards", () => {
        const start = game([["7S", "7C"], [], ["2C", "2H"], ["2D", POUILLEUX]]);
        expect(target(start)).toBe(2);
        const after = applyMove(start, {type: "pair", seat: 0, cards: ["7S", "7C"]});
        expect(after.turn).toBe(2);
        expect(after.hasDrawn).toBe(false);
    });

    it("ends with the player left with the jack of spades", () => {
        const start = game([["7S"], ["7C", POUILLEUX]]);
        const drawn = applyMove(start, {type: "draw", index: 0});
        expect(isOver(drawn)).toBe(false);
        const after = applyMove(drawn, {type: "pair", seat: 0, cards: ["7S", "7C"]});
        expect(isOver(after)).toBe(true);
        expect(after.loser).toBe(1);
        expect(isValidMove(after, {type: "endTurn"})).toBe(false);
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

    it("lets the computer play nothing out of its turn", () => {
        expect(computerMove(viewOf(game([["7S", "7C"], ["2D", "3D"]]), 0), Math.random)).not.toBeNull();
        expect(computerMove(viewOf(game([["7S", "7C"], ["2D", "3D"]]), 1), Math.random)).toBeNull();
    });

    it("always ends: computers play whole games from any deal, every pair laid but the jack of spades", () => {
        for (let seed = 0; seed < 40; seed++) {
            let current = dealPouilleux(seed % 5 + 2, seed);
            const random = seededRandom(seed);
            for (let moves = 0; moves < 2000 && !isOver(current); moves++) {
                const move = computerMove(viewOf(current, current.turn), random);
                expect(move).not.toBeNull();
                if (move === null) break;
                expect(isValidMove(current, move)).toBe(true);
                // the moves are plain data
                expect(JSON.parse(JSON.stringify(move))).toEqual(move);
                current = applyMove(current, move);
            }
            expect(current.loser).not.toBeNull();
            // the other players may still hold pairs they did not lay when the game ended
            expect(current.hands[current.loser ?? 0]).toContain(POUILLEUX);
        }
    });
});
