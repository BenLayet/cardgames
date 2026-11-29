import {describe, expect, it} from "vitest";

import {applyMove, deal__Name__, isOver, ROUNDS, scores, winners, type __Name__Game} from "./__folder__.model.ts";

const DRAW = {type: "draw"} as const;
const playAll = (game: __Name__Game) => {
    let played = game;
    while (!isOver(played)) played = applyMove(played, DRAW);
    return played;
};

describe("__English__ rules", () => {
    it("deals the same stock from the same seed", () => {
        expect(deal__Name__(2, 7)).toEqual(deal__Name__(2, 7));
        expect(deal__Name__(2, 7).stock).toHaveLength(52);
    });

    it("gives the top card of the stock to the player whose turn it is, then to the next one", () => {
        const game = deal__Name__(3, 1);
        const next = applyMove(game, DRAW);
        expect(next.piles[0]).toEqual([game.stock[game.stock.length - 1]]);
        expect(next.stock).toHaveLength(51);
        expect(next.turn).toBe(1);
        // the game played is left as it was
        expect(game.piles[0]).toEqual([]);
    });

    it("passes the turn without a card", () => {
        const game = deal__Name__(2, 1);
        const next = applyMove(game, {type: "pass"});
        expect(next.piles).toEqual([[], []]);
        expect(next.stock).toBe(game.stock);
        expect(next.turn).toBe(1);
    });

    it("ends after the last round, and a move then changes nothing", () => {
        const ended = playAll(deal__Name__(2, 3));
        expect(ended.round).toBe(ROUNDS);
        expect(ended.piles.map(pile => pile.length)).toEqual([ROUNDS, ROUNDS]);
        expect(applyMove(ended, DRAW)).toBe(ended);
    });

    it("names the players with the highest score", () => {
        const ended = playAll(deal__Name__(2, 5));
        const best = Math.max(...scores(ended));
        expect(winners(ended).every(seat => scores(ended)[seat] === best)).toBe(true);
    });
});
