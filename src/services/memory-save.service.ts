import type {MemoryGame} from "../model/memory.model.ts";

// a game of Memory in progress, as it is kept to be resumed
export type SavedMemoryGame = {
    game: MemoryGame,
    // the grid was dealt from this seed: it can be dealt again to play the same grid
    seed: number,
    // a single player counting their attempts, or several humans
    isSolo: boolean,
    playerNames: (string | null)[],
    // the moves played since the deal
    moveCount: number,
};

// a kind of game: alone or the number of players, and the number of cards
export type MemoryVariant = { players: "solo" | number, cardCount: number };
export const sameMemoryVariant = (a: MemoryVariant, b: MemoryVariant) => a.players === b.players && a.cardCount === b.cardCount;
export const memoryVariant = (playerCount: number, cardCount: number): MemoryVariant =>
    ({players: playerCount <= 1 ? "solo" : playerCount, cardCount});

// Keeps the games of Memory in progress so that they can be resumed after going back or closing the application:
// one game for each kind of game
export interface MemorySaveService {
    // null when there is no game to resume with these choices
    load(variant: MemoryVariant): SavedMemoryGame | null;
    save(variant: MemoryVariant, game: SavedMemoryGame): void;
    clear(variant: MemoryVariant): void;
    // the choices that have a game to resume
    savedVariants(): MemoryVariant[];
}
