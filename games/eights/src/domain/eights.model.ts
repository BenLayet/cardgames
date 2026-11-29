import {type Card, createDeck, type Rank, seededRandom, shuffleDeck, SUITS, type Suit} from "@cardgames/game-api/deck.model.ts";

// Huit américain (Crazy Eights): each player in turn lays a card of their hand on the discard pile, of the same suit
// or the same rank as its top card. An eight is laid on anything, and its player names the suit to follow.
// A player who cannot lay a card draws one: they may lay it if it can be laid, otherwise their turn is over.
// The first player without any card wins.
// The functions below never change the given game, they return a new one (CLAUDE.md §9).

export type EightsGame = {
    // the hand of each seat: hidden from the other players
    hands: Card[][];
    // the cards to draw, the next one last: hidden from every player
    stock: Card[];
    // the cards laid, the top one last
    discard: Card[];
    // the suit to follow: the suit of the top card, or the one named with an eight
    suit: Suit;
    // whose turn it is
    turn: number;
    // the seat that has drawn a card in this turn: it may only lay that card, or pass
    drawn: Card | null;
    // the seat without any card left, null while the game goes on
    winner: number | null;
    // the discard pile, once the stock is empty, is shuffled from this seed and the number of times it was shuffled
    seed: number;
    reshuffles: number;
};

// a player lays a card (naming the suit to follow with an eight), draws one, or passes after drawing
export type EightsMove = { type: "play", card: Card, suit?: Suit } | { type: "draw" } | { type: "pass" };

export const EIGHT: Rank = "8";
const rankOf = (card: Card) => card.charAt(0) as Rank;
const suitOf = (card: Card) => card.charAt(1) as Suit;
export const isEight = (card: Card) => rankOf(card) === EIGHT;

// the cards dealt to each player: 7 between two, 5 from three players on
export const handSize = (seatCount: number) => seatCount <= 2 ? 7 : 5;
export const EIGHTS_MAX_SEATS = 6;

// the game dealt from a seed: the same seed always gives the same game;
// the first card of the discard pile is never an eight, so that the first suit is not chosen by nobody
export const dealEights = (seatCount: number, seed: number): EightsGame => {
    const deck = shuffleDeck(createDeck(52), seededRandom(seed));
    const size = handSize(seatCount);
    const hands = Array.from({length: seatCount}, (_, seat) => deck.slice(seat * size, (seat + 1) * size));
    const rest = deck.slice(seatCount * size);
    const first = rest.findIndex(card => !isEight(card));
    const top = rest[first];
    return {
        hands,
        stock: rest.filter((_, index) => index !== first),
        discard: [top],
        suit: suitOf(top),
        turn: 0,
        drawn: null,
        winner: null,
        seed,
        reshuffles: 0,
    };
};

export const topCard = (game: EightsGame): Card => game.discard[game.discard.length - 1];
// a card that can be laid on the discard pile: an eight, or a card of the suit to follow or of the rank of the top card
export const matches = (game: EightsGame, card: Card) =>
    isEight(card) || suitOf(card) === game.suit || rankOf(card) === rankOf(topCard(game));
// the cards of the player whose turn it is that can be laid now
export const playableCards = (game: EightsGame): Card[] => {
    if (game.winner !== null) return [];
    if (game.drawn !== null) return matches(game, game.drawn) ? [game.drawn] : [];
    return game.hands[game.turn].filter(card => matches(game, card));
};
// there is a card to draw: in the stock, or under the top card of the discard pile
const canRefill = (game: EightsGame) => game.stock.length > 0 || game.discard.length > 1;
export const canDraw = (game: EightsGame) => game.winner === null && game.drawn === null && playableCards(game).length === 0;
// after drawing a card, or when there is no card left to draw
export const canPass = (game: EightsGame) => game.winner === null
    && (game.drawn !== null || (playableCards(game).length === 0 && !canRefill(game)));

export const isValidMove = (game: EightsGame, move: EightsMove): boolean => {
    switch (move.type) {
        case "play":
            return playableCards(game).includes(move.card)
                && (isEight(move.card) ? move.suit !== undefined && (SUITS as readonly string[]).includes(move.suit) : move.suit === undefined);
        case "draw":
            return canDraw(game) && canRefill(game);
        case "pass":
            return canPass(game);
    }
};

const nextTurn = (game: EightsGame): EightsGame => ({...game, drawn: null, turn: (game.turn + 1) % game.hands.length});

// once the stock is empty, the discard pile but its top card is shuffled to make a new stock
const refilled = (game: EightsGame): EightsGame => {
    if (game.stock.length > 0) return game;
    const reshuffles = game.reshuffles + 1;
    const under = game.discard.slice(0, -1);
    return {...game, stock: shuffleDeck(under, seededRandom(game.seed + reshuffles)), discard: [topCard(game)], reshuffles};
};

export const applyMove = (game: EightsGame, move: EightsMove): EightsGame => {
    if (!isValidMove(game, move)) return game;
    if (move.type === "pass") return nextTurn(game);
    if (move.type === "draw") {
        const refill = refilled(game);
        const drawn = refill.stock[refill.stock.length - 1];
        const hands = refill.hands.map((hand, seat) => seat === game.turn ? [...hand, drawn] : hand);
        const after = {...refill, hands, stock: refill.stock.slice(0, -1), drawn};
        // a card that cannot be laid ends the turn
        return matches(after, drawn) ? after : nextTurn(after);
    }
    const hand = game.hands[game.turn].filter(card => card !== move.card);
    const played: EightsGame = {
        ...game,
        hands: game.hands.map((cards, seat) => seat === game.turn ? hand : cards),
        discard: [...game.discard, move.card],
        suit: move.suit ?? suitOf(move.card),
    };
    if (hand.length === 0) return {...played, drawn: null, winner: game.turn};
    return nextTurn(played);
};

export const isOver = (game: EightsGame) => game.winner !== null;

// What a player may see of the game: their own hand, the number of cards of the others, the discard pile, and the stock
// as a number of cards
export type EightsView = {
    hand: Card[], handCounts: number[], discard: Card[], stockCount: number,
    suit: Suit, turn: number, drawn: Card | null, winner: number | null,
};
export const viewOf = (game: EightsGame, seat: number): EightsView => ({
    hand: game.hands[seat],
    handCounts: game.hands.map(hand => hand.length),
    discard: game.discard,
    stockCount: game.stock.length,
    suit: game.suit,
    turn: game.turn,
    drawn: game.turn === seat ? game.drawn : null,
    winner: game.winner,
});

// The computer plays from what it may see: a card of the suit to follow or of the same rank, keeping its eights
// for when nothing else can be laid; with an eight, it names the suit it holds the most of. Without any card to lay,
// it draws, then passes when the card drawn cannot be laid.
const mostHeldSuit = (hand: Card[]): Suit => {
    const counts = SUITS.map(suit => hand.filter(card => !isEight(card) && suitOf(card) === suit).length);
    return SUITS[counts.indexOf(Math.max(...counts))];
};
export const computerMove = (view: EightsView): EightsMove => {
    const game = {discard: view.discard, suit: view.suit} as EightsGame;
    const candidates = view.drawn !== null ? [view.drawn] : view.hand;
    const playable = candidates.filter(card => matches(game, card));
    if (playable.length === 0) {
        if (view.drawn !== null || (view.stockCount === 0 && view.discard.length <= 1)) return {type: "pass"};
        return {type: "draw"};
    }
    // the card of the suit it holds the most of first, an eight last
    const plain = playable.filter(card => !isEight(card));
    const held = (card: Card) => view.hand.filter(other => suitOf(other) === suitOf(card)).length;
    if (plain.length > 0) {
        const card = [...plain].sort((a, b) => held(b) - held(a))[0];
        return {type: "play", card};
    }
    const rest = view.hand.filter(card => card !== playable[0]);
    return {type: "play", card: playable[0], suit: mostHeldSuit(rest.length > 0 ? rest : view.hand)};
};
