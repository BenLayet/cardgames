import type {MemoryVariant} from "../../../services/memory-save.service.ts";

export const createInitialState = (savedVariants: MemoryVariant[]) => ({
    isStarted: false,
    // the kinds of game (players and number of cards) that have a game to resume
    savedVariants,
});

export type State = ReturnType<typeof createInitialState>;
