import type {PouilleuxGame} from "./pouilleux.model.ts";
import type {SeatKind} from "@cardgames/game-api/games.model.ts";

// a game of Pouilleux in progress, as it is kept to be resumed
export type SavedPouilleuxGame = {
    game: PouilleuxGame,
    // who plays each seat: the first one is always a human, the others humans or the computer
    seats: SeatKind[],
    playerNames: (string | null)[],
    // the moves played since the deal
    moveCount: number,
};

// a kind of game: who plays each seat
export type PouilleuxVariant = { seats: SeatKind[] };
export const samePouilleuxVariant = (a: PouilleuxVariant, b: PouilleuxVariant) => a.seats.join() === b.seats.join();
export const pouilleuxVariant = (seats: SeatKind[]): PouilleuxVariant => ({seats: [...seats]});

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
