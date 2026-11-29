import type {ExtractComponentValuesContract, Selector, Selectors} from "@softer-components/types";

import type {State} from "./memory.component.state";
import type {Children} from "./memory.component.contract.ts";
import {memoryVariant, type MemoryVariant, sameMemoryVariant} from "../../../services/memory-save.service.ts";

const cardCount = ((_, childrenValues) => childrenValues.setup.values.cardCount()) satisfies Selector<State, Children>;
// the name shown for each seat: a single seat is a player alone
const playerNames = ((_, childrenValues) => childrenValues.setup.values.seatNames()) satisfies Selector<State, Children>;
// the kind of game chosen on the menu: one game of each kind can be resumed
const variant = ((state: State, childrenValues): MemoryVariant =>
    memoryVariant(playerNames(state, childrenValues).length, cardCount(state, childrenValues))) satisfies Selector<State, Children>;
export const selectors = {
    isStarted: (state: State) => state.isStarted,
    isStartable: (state: State) => !state.isStarted,
    cardCount,
    playerNames,
    variant,
    canResume: ((state: State, childrenValues) => !state.isStarted
        && state.savedVariants.some(saved => sameMemoryVariant(saved, variant(state, childrenValues)))) satisfies Selector<State, Children>,
} satisfies Selectors<State, Children>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
