import type {StateUpdaters} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import type {State} from "./game.component.state.ts";
import {selectors} from "./game.component.selectors.ts";
import {applyMove, dealPouilleux, isPair} from "../../../../model/pouilleux.model.ts";
import {pouilleuxVariant} from "../../../../services/pouilleux-save.service.ts";

// the seat of the selected card: the hand at the bottom (see the viewer selector)
const viewerSeat = (state: State) => selectors.viewer(state);
const forgetSelection = (state: State) => {
    state.selected = null;
    state.isNotAPair = false;
};

export const stateUpdaters: StateUpdaters<Contract, State> = {
    dealRequested: ({state, payload: {seats, playerNames}}) => {
        state.game = null;
        state.seats = seats;
        state.playerNames = playerNames;
        state.variant = pouilleuxVariant(seats);
        state.moveCount = 0;
        state.isHandShown = false;
        state.isRestored = false;
        forgetSelection(state);
    },
    // the cards come from their seed alone: the same seed deals the same game again (CLAUDE.md §9)
    dealCompleted: ({state, payload: seed}) => {
        state.game = dealPouilleux(state.seats.length, seed);
    },
    restoreRequested: ({state, payload: {seats}}) => {
        state.variant = pouilleuxVariant(seats);
    },
    gameRestored: ({state, payload: {game, seats, playerNames, moveCount}}) => {
        state.game = game;
        state.seats = seats;
        state.playerNames = playerNames;
        state.moveCount = moveCount;
        state.isHandShown = false;
        state.isRestored = true;
        forgetSelection(state);
    },
    handShown: ({state}) => {
        state.isHandShown = true;
    },
    // the first card of a pair, or another one instead; touched again, it is put back
    cardSelected: ({state, values, payload: card}) => {
        if (!values.canLayPairs() || !values.hand().includes(card)) return;
        const previous = state.selected;
        state.isNotAPair = previous !== null && previous !== card && !isPair(previous, card);
        state.selected = previous === card ? null : card;
    },
    movePlayed: ({state, payload: move}) => {
        if (state.game === null) return;
        const before = state.game;
        state.game = applyMove(before, move);
        if (state.game === before) return;
        state.moveCount++;
        const selected = state.selected;
        if (move.type === "pair" || (selected !== null && !state.game.hands[viewerSeat(state)]?.includes(selected))) forgetSelection(state);
        // between humans, the hand of the next player stays hidden until the device is in their hands
        if (state.game.turn !== before.turn) {
            state.isHandShown = false;
            forgetSelection(state);
        }
    },
};
