import type {MemoryGame} from "../../../../model/memory.model.ts";
import type {MemoryVariant} from "../../../../services/memory-save.service.ts";

export const initialState = {
    // the grid and the pairs found, null until it is dealt
    game: null as MemoryGame | null,
    // the grid was dealt from this seed, to deal the same grid again
    seed: 0,
    // the name typed for each seat, null for a player named after their number: a single seat plays alone
    playerNames: [] as (string | null)[],
    // the kind of game, under which it is saved
    variant: null as MemoryVariant | null,
    // the moves played since the deal: the first one starts saving the game
    moveCount: 0,
    // whether the last move found a pair, to say it on the status line
    lastMoveFoundPair: false,
    // a resumed game shows its cards where they are, without dealing them
    isRestored: false,
};

export type State = typeof initialState;
