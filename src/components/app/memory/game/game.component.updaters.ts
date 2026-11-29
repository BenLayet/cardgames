import type {StateUpdaters} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import type {State} from "./game.component.state.ts";
import {applyMove, dealMemory} from "../../../../model/memory.model.ts";
import {memoryVariant} from "../../../../services/memory-save.service.ts";

export const stateUpdaters: StateUpdaters<Contract, State> = {
    dealRequested: ({state, payload: {cardCount, playerNames}}) => {
        state.game = null;
        state.playerNames = playerNames;
        state.variant = memoryVariant(playerNames.length, cardCount);
        state.moveCount = 0;
        state.lastMoveFoundPair = false;
        state.isRestored = false;
    },
    // the grid comes from its seed alone: the same seed deals the same grid again (CLAUDE.md §9)
    dealCompleted: ({state, payload: seed}) => {
        if (state.variant === null) return;
        state.seed = seed;
        state.game = dealMemory(state.variant.cardCount, state.playerNames.length, seed);
    },
    restoreRequested: ({state, payload: {cardCount, playerNames}}) => {
        state.variant = memoryVariant(playerNames.length, cardCount);
    },
    gameRestored: ({state, payload: {game, seed, playerNames, moveCount}}) => {
        state.game = game;
        state.seed = seed;
        state.playerNames = playerNames;
        state.moveCount = moveCount;
        state.lastMoveFoundPair = false;
        state.isRestored = true;
    },
    movePlayed: ({state, payload: move}) => {
        if (state.game === null) return;
        const before = state.game.pairs.reduce((sum, count) => sum + count, 0);
        state.game = applyMove(state.game, move);
        state.lastMoveFoundPair = state.game.pairs.reduce((sum, count) => sum + count, 0) > before;
        state.moveCount++;
    },
};
