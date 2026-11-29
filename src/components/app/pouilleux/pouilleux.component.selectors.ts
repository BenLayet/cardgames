import type {ExtractComponentValuesContract, Selector, Selectors} from "@softer-components/types";

import type {State} from "./pouilleux.component.state";
import type {Children} from "./pouilleux.component.contract.ts";
import {pouilleuxVariant, type PouilleuxVariant, samePouilleuxVariant} from "../../../services/pouilleux-save.service.ts";

// who plays each seat: humans and computers
const seats = ((_, childrenValues) => childrenValues.setup.values.seats()) satisfies Selector<State, Children>;
// the name typed for each human, null for a computer and for a human named after their number
const playerNames = ((_, childrenValues) => {
    const kinds = childrenValues.setup.values.seats();
    return childrenValues.setup.values.seatNames().map((name, seat) => kinds[seat] === "human" ? name : null);
}) satisfies Selector<State, Children>;
// the kind of game chosen on the menu: one game of each kind can be resumed
const variant = ((state: State, childrenValues): PouilleuxVariant =>
    pouilleuxVariant(seats(state, childrenValues))) satisfies Selector<State, Children>;
export const selectors = {
    isStarted: (state: State) => state.isStarted,
    isStartable: (state: State) => !state.isStarted,
    seats,
    playerNames,
    variant,
    canResume: ((state: State, childrenValues) => !state.isStarted
        && state.savedVariants.some(saved => samePouilleuxVariant(saved, variant(state, childrenValues)))) satisfies Selector<State, Children>,
} satisfies Selectors<State, Children>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
