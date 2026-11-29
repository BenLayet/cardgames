import {type Card, createDeck, seededRandom, shuffleDeck, type Suit} from "@cardgames/game-api/deck.model.ts";

// Memory: the cards lie face down in a grid. In turn, each player turns two cards over: two cards of the same rank and
// colour make a pair, which the player keeps before playing again; otherwise both are turned back and the next player
// plays. Once every pair is found, the player with the most pairs wins.
// The functions below never change the given game, they return a new one (CLAUDE.md §9).

export type MemoryGame = {
    // the card at each place of the grid: hidden from the players until turned over
    cards: Card[];
    // the seat that found the pair of each place, null while it lies face down
    owners: (number | null)[];
    // the places turned over in this turn: none, one, or two that do not make a pair, waiting to be turned back
    flipped: number[];
    // the places that have been shown at least once: every player saw them, the computer may remember them
    seen: boolean[];
    // whose turn it is
    turn: number;
    // the pairs found and the turns played by each seat
    pairs: number[];
    attempts: number[];
};

// a player turns a card over, or turns back two cards that do not make a pair
export type MemoryMove = { type: "flip", index: number } | { type: "hide" };

// the deck sizes: 8, 12, 18 or 26 pairs
export const MEMORY_CARD_COUNTS = [16, 24, 36, 52];

const colour = (suit: Suit) => suit === "H" || suit === "D" ? "red" : "black";
// two cards of the same rank and colour: the seven of spades and the seven of clubs
export const isPair = (a: Card, b: Card) => a !== b && b.startsWith(a.charAt(0)) && colour(a.charAt(1) as Suit) === colour(b.charAt(1) as Suit);

// the grid dealt from a seed: the same seed always gives the same grid
export const dealMemory = (cardCount: number, seatCount: number, seed: number): MemoryGame => {
    const cards = shuffleDeck(createDeck(cardCount), seededRandom(seed));
    return {
        cards,
        owners: cards.map(() => null),
        flipped: [],
        seen: cards.map(() => false),
        turn: 0,
        pairs: Array.from({length: seatCount}, () => 0),
        attempts: Array.from({length: seatCount}, () => 0),
    };
};

export const isOver = (game: MemoryGame) => game.cards.length > 0 && game.owners.every(owner => owner !== null);
// two cards that do not make a pair are face up: they are turned back before anything else
export const isWaitingToHide = (game: MemoryGame) => game.flipped.length === 2;
export const canFlip = (game: MemoryGame, index: number) =>
    !isOver(game) && !isWaitingToHide(game) && index >= 0 && index < game.cards.length
    && game.owners[index] === null && !game.flipped.includes(index);
export const isValidMove = (game: MemoryGame, move: MemoryMove) =>
    move.type === "flip" ? canFlip(game, move.index) : isWaitingToHide(game);

export const applyMove = (game: MemoryGame, move: MemoryMove): MemoryGame => {
    if (!isValidMove(game, move)) return game;
    if (move.type === "hide") return {...game, flipped: [], turn: (game.turn + 1) % game.pairs.length};
    const seen = game.seen.map((wasSeen, index) => wasSeen || index === move.index);
    const flipped = [...game.flipped, move.index];
    if (flipped.length < 2) return {...game, seen, flipped};
    const attempts = game.attempts.map((count, seat) => seat === game.turn ? count + 1 : count);
    const [first, second] = flipped;
    if (!isPair(game.cards[first], game.cards[second])) return {...game, seen, flipped, attempts};
    // a pair: the player keeps it and plays again
    return {
        ...game, seen, attempts, flipped: [],
        owners: game.owners.map((owner, index) => index === first || index === second ? game.turn : owner),
        pairs: game.pairs.map((count, seat) => seat === game.turn ? count + 1 : count),
    };
};

// the seats with the most pairs, once every pair is found
export const winners = (game: MemoryGame): number[] => {
    if (!isOver(game)) return [];
    const most = Math.max(...game.pairs);
    return game.pairs.flatMap((count, seat) => count === most ? [seat] : []);
};

// What a player may see of the grid: the cards turned over and the pairs found, nothing of the others
export type MemoryPlace = { card: Card | null, owner: number | null, isFlipped: boolean };
export const visiblePlaces = (game: MemoryGame): MemoryPlace[] => game.cards.map((card, index) => {
    const isFlipped = game.flipped.includes(index);
    const owner = game.owners[index];
    return {card: isFlipped || owner !== null ? card : null, owner, isFlipped};
});
