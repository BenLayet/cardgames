import {type Card, cardValue, createDeck, seededRandom, shuffleDeck} from "@cardgames/game-api/deck.model.ts";

// The rules of __English__, in pure TypeScript: the same functions run in the browser, in the tests and later on a server
// (CLAUDE.md §9). No React, no storage, no clock, no Math.random here: the deal comes from a seed given by the caller.
//
// TODO: these are the rules of the template, to replace with the rules of the game:
// in turn, each player draws the top card of the stock onto their pile, or passes; after ROUNDS rounds,
// the highest total wins.

export const ROUNDS = 3;

export type __Name__Game = {
    // the cards still to draw, the top one last
    stock: Card[],
    // the cards drawn by each seat, the last one on top
    piles: Card[][],
    // the seat whose turn it is
    turn: number,
    // the rounds played: a round ends when every seat has played
    round: number,
};

// A move of a player: plain data, ready to be sent over the network
export type __Name__Move = { type: "draw" } | { type: "pass" };

export const deal__Name__ = (seatCount: number, seed: number): __Name__Game => ({
    stock: shuffleDeck(createDeck(52), seededRandom(seed)),
    piles: Array.from({length: seatCount}, () => []),
    turn: 0,
    round: 0,
});

export const isOver = (game: __Name__Game) => game.round >= ROUNDS || game.stock.length === 0;

// whether the player whose turn it is can play this move now; each new kind of move gets its case
export const canPlay = (game: __Name__Game, move: __Name__Move): boolean => {
    switch (move.type) {
        case "draw":
        case "pass":
            return !isOver(game);
    }
};

// (state, move) => state: a move that cannot be played leaves the game as it is
export const applyMove = (game: __Name__Game, move: __Name__Move): __Name__Game => {
    if (!canPlay(game, move)) return game;
    const turn = (game.turn + 1) % game.piles.length;
    const next = {...game, turn, round: turn === 0 ? game.round + 1 : game.round};
    if (move.type === "pass") return next;
    const card = game.stock[game.stock.length - 1];
    return {
        ...next,
        stock: game.stock.slice(0, -1),
        piles: game.piles.map((pile, seat) => seat === game.turn ? [...pile, card] : pile),
    };
};

export const scores = (game: __Name__Game) => game.piles.map(pile => pile.reduce((sum, card) => sum + cardValue(card) + 2, 0));

// the seats with the highest score; several for a tie
export const winners = (game: __Name__Game) => {
    const all = scores(game);
    const best = Math.max(...all);
    return all.flatMap((score, seat) => score === best ? [seat] : []);
};
