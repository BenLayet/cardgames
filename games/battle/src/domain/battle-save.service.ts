import type {Card} from "@cardgames/game-api/deck.model.ts";

// the cards of a seat between two rounds: in a battle, the cards on the table stay there
export type SavedBattleSeat = {
    pile: Card[],
    played: Card[],
    playedUp: boolean[],
    rank: number | null,
    eliminatedRound: number | null,
};
export type SavedBattleGame = {
    seats: SavedBattleSeat[],
    contenders: number[],
    step: "up" | "down",
    battleCount: number,
    roundNumber: number,
    lastRoundWinner: number | null,
    lastWonCount: number,
    setAsideCount: number,
    hasPlayed: boolean,
    isSolo: boolean,
    playerNames: (string | null)[],
    // how the cards collected are shuffled, null in a game saved before they were
    dealSeed: number | null,
    // the rounds after which the game stops, 0 for a game played to the end
    roundLimit: number,
    // what happened during the game, told at its end
    stats: BattleStats,
};

// What happened during a game of Bataille, told at its end
export type BattleStats = {
    // the battles of the game: a double battle counts once
    battles: number,
    // the most battles in a row in one round: 2 for a double battle
    longestBattle: number,
    // the most cards won in one round, and who won them
    biggestWin: number,
    biggestWinner: number | null,
    // the fewest cards each player held at the end of a round
    lowest: (number | null)[],
};
export const NO_STATS: BattleStats = {battles: 0, longestBattle: 0, biggestWin: 0, biggestWinner: null, lowest: []};

// a kind of game: the choices of the Bataille menu, the players, the number of cards,
// the rounds after which it stops (none for a game to the end) and the jokers added (none without)
export type BattleVariant = { players: "solo" | number, cardCount: number, rounds?: number, jokers?: number };
export const sameBattleVariant = (a: BattleVariant, b: BattleVariant) => a.players === b.players && a.cardCount === b.cardCount
    && (a.rounds ?? 0) === (b.rounds ?? 0) && (a.jokers ?? 0) === (b.jokers ?? 0);
export const battleVariant = (isSolo: boolean, playerCount: number, cardCount: number, {rounds = 0, jokers = 0}: { rounds?: number, jokers?: number } = {}): BattleVariant =>
    ({players: isSolo ? "solo" : playerCount, cardCount, ...(rounds > 0 ? {rounds} : {}), ...(jokers > 0 ? {jokers} : {})});
// the kind of a saved game: its players, and all its cards, those set aside included
export const variantOfSavedGame = (game: SavedBattleGame): BattleVariant => battleVariant(game.isSolo, game.seats.length,
    game.seats.reduce((count, seat) => count + seat.pile.length + seat.played.length, game.setAsideCount));

// Keeps the Bataille games in progress so that they can be resumed after going back or closing the application:
// one game for each kind of game
export interface BattleSaveService {
    // null when there is no game to resume with these choices
    load(variant: BattleVariant): SavedBattleGame | null;
    save(variant: BattleVariant, game: SavedBattleGame): void;
    clear(variant: BattleVariant): void;
    // the choices that have a game to resume
    savedVariants(): BattleVariant[];
}
