import type {__Name__Game} from "./__folder__.model.ts";

// a game of __English__ in progress, as it is kept to be resumed
export type Saved__Name__Game = {
    game: __Name__Game,
    // the stock was shuffled from this seed
    seed: number,
    playerNames: (string | null)[],
    // the moves played since the deal
    moveCount: number,
};

// a kind of game, which has its own save (CLAUDE.md §2): here the number of players
export type __Name__Variant = { players: number };
export const same__Name__Variant = (a: __Name__Variant, b: __Name__Variant) => a.players === b.players;

// Keeps the games in progress so that they can be resumed after going back or closing the application:
// one game for each kind of game
export interface __Name__SaveService {
    // null when there is no game to resume with these choices
    load(variant: __Name__Variant): Saved__Name__Game | null;
    save(variant: __Name__Variant, game: Saved__Name__Game): void;
    clear(variant: __Name__Variant): void;
    // the choices that have a game to resume
    savedVariants(): __Name__Variant[];
}
