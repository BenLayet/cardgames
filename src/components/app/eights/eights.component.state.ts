import type {EightsVariant} from "../../../services/eights-save.service.ts";

export const createInitialState = (savedVariants: EightsVariant[]) => ({
    isStarted: false,
    // the kinds of game (players and number of cards) that have a game to resume
    savedVariants,
});

export type State = ReturnType<typeof createInitialState>;
