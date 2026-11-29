import type {PouilleuxGame} from "../model/pouilleux.model.ts";

// a game of Pouilleux in progress, as it is kept to be resumed
export type SavedPouilleuxGame = {
    game: PouilleuxGame,
    // one human against the computer, which plays the second seat, or only humans
    isSolo: boolean,
    playerNames: (string | null)[],
    // the moves played since the deal
    moveCount: number,
};

// a kind of game: alone against the computer, or the number of humans
export type PouilleuxVariant = { players: "solo" | number };
export const samePouilleuxVariant = (a: PouilleuxVariant, b: PouilleuxVariant) => a.players === b.players;
export const pouilleuxVariant = (isSolo: boolean, playerCount: number): PouilleuxVariant => ({players: isSolo ? "solo" : playerCount});

// Keeps the games of Pouilleux in progress so that they can be resumed after going back or closing the application:
// one game for each kind of game
export interface PouilleuxSaveService {
    // null when there is no game to resume with these choices
    load(variant: PouilleuxVariant): SavedPouilleuxGame | null;
    save(variant: PouilleuxVariant, game: SavedPouilleuxGame): void;
    clear(variant: PouilleuxVariant): void;
    // the choices that have a game to resume
    savedVariants(): PouilleuxVariant[];
}
