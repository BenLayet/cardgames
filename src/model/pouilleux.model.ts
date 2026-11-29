import {type Card, createDeck, seededRandom, shuffleDeck, type Suit} from "./deck.model.ts";

// Pouilleux (Old Maid): the jack of clubs is taken out of the deck, and the other 51 cards are dealt to every player.
// Each player lays down their pairs: two cards of the same rank and colour. Then, in turn, each player draws a card,
// without seeing it, from the hand of the next player who still holds cards, and lays it down with its pair if they
// hold it. A player without cards is out of the game, safe. The player left with the jack of spades, which has no pair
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
    // the last card drawn: who drew it from whom, and whether it made a pair; the card itself is seen by the drawer only
    lastDraw: { from: number, by: number, card: Card, paired: boolean } | null;
    // the seat left with the jack of spades, null while the game goes on
    loser: number | null;
    // the hand of a player is shuffled after each card it gains or loses, from this seed and the number of draws,
    // so that where the cards lie tells the others nothing
    seed: number;
    draws: number;
};

// a player draws the card at this place of the hand of the next player
export type PouilleuxMove = { type: "draw", index: number };

const colour = (suit: Suit) => suit === "H" || suit === "D" ? "red" : "black";
// two cards of the same rank and colour: the seven of spades and the seven of clubs
export const isPair = (a: Card, b: Card) => a !== b && b.startsWith(a.charAt(0)) && colour(a.charAt(1) as Suit) === colour(b.charAt(1) as Suit);

// a hand without its pairs, and the pairs taken out, two cards after two cards
export const withoutPairs = (hand: Card[]): { hand: Card[], pairs: Card[] } => {
    const kept: Card[] = [];
    const pairs: Card[] = [];
    hand.forEach(card => {
        const match = kept.findIndex(other => isPair(card, other));
        if (match < 0) kept.push(card);
        else pairs.push(kept.splice(match, 1)[0], card);
    });
    return {hand: kept, pairs};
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
// the game ends once a single player holds cards: the jack of spades
const ended = (game: PouilleuxGame): PouilleuxGame => {
    const holders = inGame(game.hands);
    return holders.length <= 1 ? {...game, loser: holders.at(0) ?? null} : game;
};

// the game dealt from a seed, each player having laid down their pairs: the same seed always gives the same game.
// The first player is the first one who still holds cards
export const dealPouilleux = (seatCount: number, seed: number): PouilleuxGame => {
    const deck = shuffleDeck(createDeck(52).filter(card => card !== REMOVED), seededRandom(seed));
    const dealt = Array.from({length: seatCount}, (_, seat) => deck.filter((_, index) => index % seatCount === seat));
    const sorted = dealt.map(withoutPairs);
    const hands = sorted.map(({hand}, seat) => shuffled(hand, seed + seat + 1));
    const first = hands.findIndex(hand => hand.length > 0);
    return ended({hands, pairs: sorted.map(({pairs}) => pairs), turn: first, lastDraw: null, loser: null, seed, draws: 0});
};

export const isOver = (game: PouilleuxGame) => game.loser !== null || inGame(game.hands).length <= 1;
// whose hand the player whose turn it is draws from
export const target = (game: PouilleuxGame): number | null => isOver(game) ? null : nextHolder(game.hands, game.turn);
export const isValidMove = (game: PouilleuxGame, move: PouilleuxMove): boolean => {
    const from = target(game);
    return from !== null && Number.isInteger(move.index) && move.index >= 0 && move.index < game.hands[from].length;
};

export const applyMove = (game: PouilleuxGame, move: PouilleuxMove): PouilleuxGame => {
    const from = target(game);
    if (from === null || !isValidMove(game, move)) return game;
    const by = game.turn;
    const card = game.hands[from][move.index];
    const draws = game.draws + 1;
    const {hand, pairs} = withoutPairs([...game.hands[by], card]);
    const hands = game.hands.map((cards, seat) => {
        if (seat === from) return cards.filter((_, index) => index !== move.index);
        // the hand that gained a card is shuffled, as a player mixes their cards before the next one draws
        if (seat === by) return shuffled(hand, game.seed + draws * 7 + seat);
        return cards;
    });
    const after: PouilleuxGame = {
        ...game, hands, draws,
        pairs: game.pairs.map((laid, seat) => seat === by ? [...laid, ...pairs] : laid),
        lastDraw: {from, by, card, paired: pairs.length > 0},
    };
    const over = ended(after);
    if (over.loser !== null || inGame(hands).length <= 1) return over;
    // the next player who still holds cards
    return {...after, turn: nextHolder(hands, by) ?? by};
};

// What a player may see: their own hand, the number of cards of the others, the pairs laid down,
// and the last card drawn only when they drew it or it was drawn from them
export type PouilleuxView = {
    hand: Card[], handCounts: number[], pairs: Card[][], turn: number, target: number | null, loser: number | null,
    lastDraw: { from: number, by: number, card: Card | null, paired: boolean } | null,
};
export const viewOf = (game: PouilleuxGame, seat: number): PouilleuxView => ({
    hand: game.hands[seat],
    handCounts: game.hands.map(hand => hand.length),
    pairs: game.pairs,
    turn: game.turn,
    target: target(game),
    loser: game.loser,
    lastDraw: game.lastDraw === null ? null : {
        ...game.lastDraw,
        card: game.lastDraw.by === seat || game.lastDraw.from === seat || game.lastDraw.paired ? game.lastDraw.card : null,
    },
});

// The computer draws any card: nobody knows where the jack of spades lies
export const computerMove = (view: PouilleuxView, random: () => number): PouilleuxMove => {
    const count = view.target === null ? 0 : view.handCounts[view.target];
    return {type: "draw", index: Math.min(count - 1, Math.floor(random() * count))};
};
