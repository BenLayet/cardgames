import {type Card, createDeck, seededRandom, shuffleDeck, type Suit} from "@cardgames/game-api/deck.model.ts";

// Pouilleux (Old Maid): the jack of clubs is taken out of the deck, and the other 51 cards are dealt to every player.
// The players lay down their pairs themselves: two cards of the same rank and colour. In turn, each player draws a card,
// without seeing it, from the hand of the next player who still holds cards, may lay down pairs, then ends their turn.
// A player without cards is out of the game, safe. The player left with the jack of spades, which has no pair
// any more, is the "pouilleux" and loses.
// The functions below never change the given game, they return a new one (CLAUDE.md §9).

export const POUILLEUX: Card = "JS";
const REMOVED: Card = "JC";

export type PouilleuxGame = {
    // the hand of each seat: hidden from the other players
    hands: Card[][];
    // the pairs laid down by each seat, as they were laid
    pairs: Card[][];
    // whose turn it is
    turn: number;
    // whether the player whose turn it is has drawn their card: then they may only lay pairs and end their turn
    hasDrawn: boolean;
    // the last card drawn: who drew it from whom; the card itself is seen by these two players only
    lastDraw: { from: number, by: number, card: Card } | null;
    // the seat left with the jack of spades, null while the game goes on
    loser: number | null;
    // the hand of a player is shuffled after each card it gains, from this seed and the number of draws,
    // so that where the cards lie tells the others nothing
    seed: number;
    draws: number;
};

// what a player does: draw the card at this place of the hand of the next player; lay down a pair of their hand
// (a player may lay their pairs at any time, so the move says whose they are); end their turn once they have drawn
export type PouilleuxMove =
    | { type: "draw", index: number }
    | { type: "pair", seat: number, cards: [Card, Card] }
    | { type: "endTurn" };

const colour = (suit: Suit) => suit === "H" || suit === "D" ? "red" : "black";
// two cards of the same rank and colour: the seven of spades and the seven of clubs
export const isPair = (a: Card, b: Card) => a !== b && b.startsWith(a.charAt(0)) && colour(a.charAt(1) as Suit) === colour(b.charAt(1) as Suit);

// the first pair a hand holds, null when it holds none
export const findPair = (hand: Card[]): [Card, Card] | null => {
    for (let i = 0; i < hand.length; i++) {
        const match = hand.slice(i + 1).find(other => isPair(hand[i], other));
        if (match !== undefined) return [hand[i], match];
    }
    return null;
};

export const POUILLEUX_MAX_SEATS = 6;
const shuffled = (hand: Card[], seed: number) => shuffleDeck(hand, seededRandom(seed));
// the seats that still hold cards
const inGame = (hands: Card[][]) => hands.flatMap((hand, seat) => hand.length > 0 ? [seat] : []);
// the next seat after this one that still holds cards, or null when there is none
const nextHolder = (hands: Card[][], seat: number): number | null => {
    for (let step = 1; step < hands.length; step++) {
        const other = (seat + step) % hands.length;
        if (hands[other].length > 0) return other;
    }
    return null;
};
// the game ends once a single player holds cards: they hold the jack of spades
const ended = (game: PouilleuxGame): PouilleuxGame => {
    const holders = inGame(game.hands);
    return holders.length <= 1 ? {...game, loser: holders.at(0) ?? null} : game;
};
// the turn goes to the next player who still holds cards, who has not drawn yet
const passTurn = (game: PouilleuxGame): PouilleuxGame =>
    ({...game, turn: nextHolder(game.hands, game.turn) ?? game.turn, hasDrawn: false});

// the game dealt from a seed, every pair still in the hands: the same seed always gives the same game
export const dealPouilleux = (seatCount: number, seed: number): PouilleuxGame => {
    const deck = shuffleDeck(createDeck(52).filter(card => card !== REMOVED), seededRandom(seed));
    const hands = Array.from({length: seatCount}, (_, seat) => deck.filter((_, index) => index % seatCount === seat));
    return {hands, pairs: hands.map(() => []), turn: 0, hasDrawn: false, lastDraw: null, loser: null, seed, draws: 0};
};

export const isOver = (game: PouilleuxGame) => game.loser !== null || inGame(game.hands).length <= 1;
// whose hand the player whose turn it is draws from
export const target = (game: PouilleuxGame): number | null => isOver(game) ? null : nextHolder(game.hands, game.turn);

export const isValidMove = (game: PouilleuxGame, move: PouilleuxMove): boolean => {
    if (isOver(game)) return false;
    switch (move.type) {
        case "draw": {
            const from = target(game);
            return !game.hasDrawn && from !== null && Number.isInteger(move.index) && move.index >= 0 && move.index < game.hands[from].length;
        }
        case "pair": {
            const hand = game.hands.at(move.seat);
            const [a, b] = move.cards;
            return Number.isInteger(move.seat) && move.seat >= 0 && hand !== undefined && hand.includes(a) && hand.includes(b) && isPair(a, b);
        }
        case "endTurn":
            return game.hasDrawn;
    }
};

export const applyMove = (game: PouilleuxGame, move: PouilleuxMove): PouilleuxGame => {
    if (!isValidMove(game, move)) return game;
    switch (move.type) {
        case "draw": {
            const from = target(game) ?? game.turn;
            const by = game.turn;
            const card = game.hands[from][move.index];
            const draws = game.draws + 1;
            const hands = game.hands.map((cards, seat) => {
                if (seat === from) return cards.filter((_, index) => index !== move.index);
                // the hand that gained a card is shuffled, as a player mixes their cards before the next one draws
                if (seat === by) return shuffled([...cards, card], game.seed + draws * 7 + seat);
                return cards;
            });
            return ended({...game, hands, draws, hasDrawn: true, lastDraw: {from, by, card}});
        }
        case "pair": {
            const hands = game.hands.map((cards, seat) => seat === move.seat ? cards.filter(card => !move.cards.includes(card)) : cards);
            const pairs = game.pairs.map((laid, seat) => seat === move.seat ? [...laid, ...move.cards] : laid);
            const after = ended({...game, hands, pairs});
            // the player whose turn it is laid their last cards: they are out, the next one plays
            return after.loser === null && move.seat === game.turn && hands[move.seat].length === 0 ? passTurn(after) : after;
        }
        case "endTurn":
            return passTurn(game);
    }
};

// What a player may see: their own hand, the number of cards of the others, the pairs laid down,
// and the last card drawn only when they drew it or it was drawn from them
export type PouilleuxView = {
    seat: number,
    hand: Card[], handCounts: number[], pairs: Card[][], turn: number, hasDrawn: boolean, target: number | null, loser: number | null,
    lastDraw: { from: number, by: number, card: Card | null } | null,
};
export const viewOf = (game: PouilleuxGame, seat: number): PouilleuxView => ({
    seat,
    hand: game.hands[seat],
    handCounts: game.hands.map(hand => hand.length),
    pairs: game.pairs,
    turn: game.turn,
    hasDrawn: game.hasDrawn,
    target: target(game),
    loser: game.loser,
    lastDraw: game.lastDraw === null ? null : {
        ...game.lastDraw,
        card: game.lastDraw.by === seat || game.lastDraw.from === seat ? game.lastDraw.card : null,
    },
});

// The computer plays its turn one move after the other: it lays its pairs, draws any card (nobody knows where
// the jack of spades lies), lays the pair it may have made, then ends its turn; null when it is not its turn
export const computerMove = (view: PouilleuxView, random: () => number): PouilleuxMove | null => {
    if (view.loser !== null || view.turn !== view.seat || view.target === null) return null;
    const pair = findPair(view.hand);
    if (pair !== null) return {type: "pair", seat: view.seat, cards: pair};
    if (view.hasDrawn) return {type: "endTurn"};
    const count = view.handCounts[view.target];
    return {type: "draw", index: Math.min(count - 1, Math.floor(random() * count))};
};
