import type {StateUpdaters} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import {initialState, type State} from "./game.component.state.ts";
import {
    canPickCards,
    collectCompletedSequences,
    dealRow,
    clickDestinationsOf,
    destinationsOf,
    findHints,
    moveCards,
    type Table,
    withSavedPosition,
} from "../../../../model/spider.model.ts";

// The model returns a new table, the previous one is kept to be restored by an undo
const play = (state: State, next: (table: Table) => Table): void => {
    state.history.push(state.table);
    state.table = next(state.table);
    state.moveCount++;
    state.selected = null;
    state.hintIndex = null;
};

export const stateUpdaters: StateUpdaters<Contract, State> = {
    dealRequested: ({payload: {suitCount, cardCount, daily}}) =>
        ({...initialState, variant: daily === undefined ? {suitCount, cardCount} : {suitCount, cardCount, daily}}),
    dealPicked: ({state, payload: seed}) => {
        state.seed = seed;
    },
    restoreRequested: ({state, payload: variant}) => {
        state.variant = variant;
    },
    dealCompleted: ({state, payload}) => {
        state.table = payload;
    },
    gameRestored: ({state, payload}) => ({...initialState, ...payload, variant: state.variant}),
    // a click on a card that is not where the selected cards go picks that card, see the forwarders
    cardPicked: ({state, payload}) => {
        const isAlreadySelected = state.selected?.column === payload.column && state.selected.index === payload.index;
        // cards with a single destination go there right away, see the forwarders
        const hasSeveralDestinations = canPickCards(state.table, payload) && clickDestinationsOf(state.table, payload).length > 1;
        state.selected = !isAlreadySelected && hasSeveralDestinations ? payload : null;
        state.hintIndex = null;
    },
    // a click on a column where the selected cards go moves them, see the forwarders
    columnClicked: ({state, payload: column}) => {
        if (state.selected !== null && !destinationsOf(state.table, state.selected).includes(column)) state.selected = null;
        state.hintIndex = null;
    },
    moveRequested: ({state}) => {
        state.selected = null;
    },
    cardsMoved: ({state, payload: {from, to}}) => play(state, table => moveCards(table, from, to)),
    stockClicked: ({state}) => {
        state.selected = null;
        state.hintIndex = null;
    },
    rowDealt: ({state}) => play(state, dealRow),
    // collecting is part of the move or the deal before it: an undo restores the table before both
    sequencesCollected: ({state}) => {
        state.table = collectCompletedSequences(state.table);
    },
    undoRequested: ({state}) => {
        state.selected = null;
        state.hintIndex = null;
    },
    moveUndone: ({state}) => {
        const previous = state.history.pop();
        if (previous === undefined) return;
        state.table = previous;
        state.moveCount++;
        state.usedUndo = true;
    },
    // each press shows the next hint: cards to move are selected, as if they had been clicked;
    // the press after the last hint hides it, the next one starts again with the first hint
    hintRequested: ({state}) => {
        const hints = findHints(state.table);
        const next = state.hintIndex === null ? 0 : state.hintIndex + 1;
        state.hintIndex = next < hints.length ? next : null;
        const hint = state.hintIndex === null ? null : hints[state.hintIndex];
        state.selected = hint?.kind === "move" ? hint.from : null;
        if (hint !== null) state.usedHint = true;
    },
    positionSaveRequested: ({state, payload: savedAt}) => {
        if (state.gameEnded) return;
        state.positions = withSavedPosition(state.positions, {
            table: state.table, history: [...state.history], moveCount: state.moveCount, savedAt,
        });
    },
    // the position comes back with its undo history, so that the undo goes on from there;
    // going back counts as a move, as an undo does, and the position stays saved
    positionRestored: ({state, payload: index}) => {
        const position = state.positions[index];
        state.table = position.table;
        state.history = [...position.history];
        state.moveCount++;
        state.usedUndo = true;
        state.selected = null;
        state.hintIndex = null;
    },
    positionDeleted: ({state, payload: index}) => {
        state.positions.splice(index, 1);
    },
    winRecorded: ({state, payload}) => {
        state.win = payload;
    },
    gameEnded: ({state}) => {
        state.gameEnded = true;
    },
    playAgainRequested: () => initialState,
};
