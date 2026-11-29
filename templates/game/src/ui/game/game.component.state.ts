import type {__Name__Game} from "../../domain/__folder__.model.ts";
import type {__Name__Variant} from "../../domain/__folder__-save.service.ts";

export const initialState = {
    // the game, null until it is dealt
    game: null as __Name__Game | null,
    // the stock was shuffled from this seed
    seed: 0,
    // the name typed for each seat, null for a player named after their number
    playerNames: [] as (string | null)[],
    // the kind of game, under which it is saved
    variant: null as __Name__Variant | null,
    // the moves played since the deal: the first one starts saving the game (CLAUDE.md §2)
    moveCount: 0,
    // a resumed game shows its cards where they are, without dealing them (CLAUDE.md §7)
    isRestored: false,
};

export type State = typeof initialState;
