import {describe, expect, it} from "vitest";

import {applyMove, canDraw, canPass, computerMove, dealEights, type EightsGame, type EightsMove, isValidMove, playableCards, viewOf} from "./eights.model.ts";
import {DECK} from "@cardgames/game-api/deck.model.ts";

// a game with known cards: the 5 of hearts on the discard pile
const game = (hands: EightsGame["hands"], stock: EightsGame["stock"] = ["2C", "3C"], discard: EightsGame["discard"] = ["5H"]): EightsGame =>
    ({hands, stock, discard, suit: "H", turn: 0, drawn: null, winner: null, seed: 1, reshuffles: 0});
const play = (start: EightsGame, moves: EightsMove[]) => moves.reduce(applyMove, start);

describe("huit américain", () => {
    it("deals 7 cards each between two players, 5 from three on, and never starts on an eight", () => {
        const two = dealEights(2, 9);
        expect(two.hands.map(hand => hand.length)).toEqual([7, 7]);
        const six = dealEights(6, 9);
        expect(six.hands.map(hand => hand.length)).toEqual([5, 5, 5, 5, 5, 5]);
        expect(six.stock.length + six.discard.length).toBe(52 - 30);
        for (let seed = 0; seed < 200; seed++) expect(dealEights(3, seed).discard[0].charAt(0)).not.toBe("8");
        expect(dealEights(2, 9)).toEqual(two);
        expect([...two.hands.flat(), ...two.stock, ...two.discard].sort()).toEqual([...DECK].sort());
    });

    it("lays a card of the same suit or of the same rank, and the next player plays", () => {
        const start = game([["9H", "5S", "KC"], ["2D"]]);
        expect(playableCards(start)).toEqual(["9H", "5S"]);
        const after = applyMove(start, {type: "play", card: "5S"});
        expect(after.discard).toEqual(["5H", "5S"]);
        expect(after.suit).toBe("S");
        expect(after.hands[0]).toEqual(["9H", "KC"]);
        expect(after.turn).toBe(1);
        expect(applyMove(start, {type: "play", card: "KC"})).toBe(start);
    });

    it("lays an eight on anything, its player naming the suit to follow", () => {
        const start = game([["8C", "KC"], ["2D"]]);
        expect(isValidMove(start, {type: "play", card: "8C"})).toBe(false);
        const after = applyMove(start, {type: "play", card: "8C", suit: "D"});
        expect(after.suit).toBe("D");
        expect(playableCards(after)).toEqual(["2D"]);
    });

    it("draws a card only without any card to lay, and lays it if it can be laid", () => {
        const start = game([["KC"], ["2D"]], ["2C", "3H"]);
        expect(canDraw(game([["5S"], ["2D"]]))).toBe(false);
        const drawn = applyMove(start, {type: "draw"});
        expect(drawn.hands[0]).toEqual(["KC", "3H"]);
        expect(drawn.turn).toBe(0);
        expect(playableCards(drawn)).toEqual(["3H"]);
        expect(canPass(drawn)).toBe(true);
        expect(applyMove(drawn, {type: "pass"}).turn).toBe(1);
        expect(applyMove(drawn, {type: "play", card: "3H"}).discard).toEqual(["5H", "3H"]);
    });

    it("ends the turn when the card drawn cannot be laid", () => {
        const after = applyMove(game([["KC"], ["2D"]], ["3H", "2C"]), {type: "draw"});
        expect(after.hands[0]).toEqual(["KC", "2C"]);
        expect(after.turn).toBe(1);
        expect(after.drawn).toBeNull();
    });

    it("shuffles the discard pile under its top card into a new stock once the stock is empty", () => {
        const start = game([["KC"], ["2D"]], [], ["2S", "3D", "5H"]);
        const after = applyMove(start, {type: "draw"});
        expect(after.discard).toEqual(["5H"]);
        expect(after.stock.length + after.hands[0].length).toBe(3);
        expect(after.reshuffles).toBe(1);
        // nothing to draw at all: the player passes
        const stuck = game([["KC"], ["2D"]], [], ["5H"]);
        expect(canDraw(stuck) && isValidMove(stuck, {type: "draw"})).toBe(false);
        expect(canPass(stuck)).toBe(true);
    });

    it("is won by the first player without any card", () => {
        const after = play(game([["9H"], ["2D", "3D"]]), [{type: "play", card: "9H"}]);
        expect(after.winner).toBe(0);
        expect(playableCards(after)).toEqual([]);
        expect(isValidMove(after, {type: "draw"})).toBe(false);
    });

    it("shows each player their own hand only, the others as a number of cards", () => {
        const start = game([["9H", "KC"], ["2D"]]);
        const view = viewOf(start, 1);
        expect(view.hand).toEqual(["2D"]);
        expect(view.handCounts).toEqual([2, 1]);
        expect(view.stockCount).toBe(2);
        expect(JSON.stringify(view)).not.toContain("KC");
    });

    it("lets the computer lay a plain card before an eight, name its best suit, or draw", () => {
        const start = {...game([["2D"], ["8S", "9H", "KC", "QC"]]), turn: 1};
        expect(computerMove(viewOf(start, 1))).toEqual({type: "play", card: "9H"});
        const onlyEight = {...game([["2D"], ["8S", "KC", "QC"]]), turn: 1};
        expect(computerMove(viewOf(onlyEight, 1))).toEqual({type: "play", card: "8S", suit: "C"});
        const none = {...game([["2D"], ["KC"]]), turn: 1};
        expect(computerMove(viewOf(none, 1))).toEqual({type: "draw"});
    });

    it("always ends: two computers play a whole game from any deal", () => {
        for (let seed = 0; seed < 50; seed++) {
            let current = dealEights(seed % 5 + 2, seed);
            for (let moves = 0; moves < 2000 && current.winner === null; moves++) {
                const move = computerMove(viewOf(current, current.turn));
                expect(isValidMove(current, move)).toBe(true);
                current = applyMove(current, move);
            }
            expect(current.winner).not.toBeNull();
        }
    });
});
