import type {StateUpdaters} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import type {State} from "./game.component.state.ts";
import {applyMove, dealEights} from "../../../../model/eights.model.ts";
import {eightsVariant} from "../../../../services/eights-save.service.ts";

export const stateUpdaters: StateUpdaters<Contract, State> = {
    dealRequested: ({state, payload: {isSolo, playerNames}}) => {
        state.game = null;
        state.isSolo = isSolo;
        state.playerNames = playerNames;
        state.variant = eightsVariant(isSolo, playerNames.length);
        state.moveCount = 0;
        state.isHandShown = false;
        state.lastMove = null;
        state.isRestored = false;
    },
    // the cards come from their seed alone: the same seed deals the same game again (CLAUDE.md §9)
    dealCompleted: ({state, payload: seed}) => {
        state.game = dealEights(state.playerNames.length, seed);
    },
    restoreRequested: ({state, payload: {isSolo, playerNames}}) => {
        state.variant = eightsVariant(isSolo, playerNames.length);
    },
    gameRestored: ({state, payload: {game, isSolo, playerNames, moveCount}}) => {
        state.game = game;
        state.isSolo = isSolo;
        state.playerNames = playerNames;
        state.moveCount = moveCount;
        state.isHandShown = false;
        state.lastMove = null;
        state.isRestored = true;
    },
    handShown: ({state}) => {
        state.isHandShown = true;
    },
    movePlayed: ({state, payload: move}) => {
        if (state.game === null) return;
        const before = state.game;
        state.game = applyMove(before, move);
        if (state.game === before) return;
        state.moveCount++;
        state.lastMove = {seat: before.turn, type: move.type, ...(move.type === "play" && move.suit ? {suit: move.suit} : {})};
        // between humans, the hand of the next player stays hidden until the device is in their hands
        if (state.game.turn !== before.turn) state.isHandShown = false;
    },
};
