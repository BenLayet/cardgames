import type {ExtractComponentValuesContract, Selector, Selectors} from "@softer-components/types";

import type {State} from "./pouilleux.component.state";
import type {Children} from "./pouilleux.component.contract.ts";
import {pouilleuxVariant, type PouilleuxVariant, samePouilleuxVariant} from "../../../services/pouilleux-save.service.ts";

// one human against the computer, or only humans
const isSolo = ((_, childrenValues) => childrenValues.setup.values.seats().includes("computer")) satisfies Selector<State, Children>;
// the name shown for each seat, the computer's included
const playerNames = ((_, childrenValues) => childrenValues.setup.values.seatNames()) satisfies Selector<State, Children>;
// the kind of game chosen on the menu: one game of each kind can be resumed
const variant = ((state: State, childrenValues): PouilleuxVariant =>
    pouilleuxVariant(isSolo(state, childrenValues), playerNames(state, childrenValues).length)) satisfies Selector<State, Children>;
export const selectors = {
    isStarted: (state: State) => state.isStarted,
    isStartable: (state: State) => !state.isStarted,
    isSolo,
    playerNames,
    variant,
    canResume: ((state: State, childrenValues) => !state.isStarted
        && state.savedVariants.some(saved => samePouilleuxVariant(saved, variant(state, childrenValues)))) satisfies Selector<State, Children>,
} satisfies Selectors<State, Children>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
