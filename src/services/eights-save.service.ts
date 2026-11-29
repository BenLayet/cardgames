import type {EightsGame} from "../model/eights.model.ts";

// a game of Huit américain in progress, as it is kept to be resumed
export type SavedEightsGame = {
    game: EightsGame,
    // one human against the computer, which plays the second seat, or only humans
    isSolo: boolean,
    playerNames: (string | null)[],
    // the moves played since the deal
    moveCount: number,
};

// a kind of game: alone against the computer, or the number of humans
export type EightsVariant = { players: "solo" | number };
export const sameEightsVariant = (a: EightsVariant, b: EightsVariant) => a.players === b.players;
export const eightsVariant = (isSolo: boolean, playerCount: number): EightsVariant => ({players: isSolo ? "solo" : playerCount});

// Keeps the games of Huit américain in progress so that they can be resumed after going back or closing the application:
// one game for each kind of game
export interface EightsSaveService {
    // null when there is no game to resume with these choices
    load(variant: EightsVariant): SavedEightsGame | null;
    save(variant: EightsVariant, game: SavedEightsGame): void;
    clear(variant: EightsVariant): void;
    // the choices that have a game to resume
    savedVariants(): EightsVariant[];
}
