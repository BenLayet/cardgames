import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import type {State} from "./game.component.state.ts";
import {
    canDealRow,
    destinationsOf,
    findHints,
    hasCompletedSequence,
    isWon,
    movableRunStart,
    sequenceCountOf,
    stockRowCount,
    replacedPosition,
    type SavedSpiderGame,
} from "../../../../model/spider.model.ts";

export const selectors = {
    table: (state: State) => state.table,
    columns: (state: State) => state.table.columns,
    // index of the first card that can be picked up in each column
    movableRunStarts: (state: State) => state.table.columns.map(movableRunStart),
    completed: (state: State) => state.table.completed,
    stockRowCount: (state: State) => stockRowCount(state.table),
    canDealRow: (state: State) => canDealRow(state.table),
    // the stock is not empty but a column is
    isDealBlocked: (state: State) => state.table.stock.length > 0 && !canDealRow(state.table),
    hasCompletedSequence: (state: State) => hasCompletedSequence(state.table),
    isWon: (state: State) => isWon(state.table),
    selected: (state: State) => state.selected,
    // the columns where the selected cards can go
    destinations: (state: State) => state.selected === null ? [] : destinationsOf(state.table, state.selected),
    hint: (state: State) => {
        if (state.hintIndex === null) return null;
        const hints = findHints(state.table);
        return hints[state.hintIndex % hints.length];
    },
    moveCount: (state: State) => state.moveCount,
    canUndo: (state: State) => state.history.length > 0 && !state.gameEnded,
    hasGameEnded: (state: State) => state.gameEnded,
    positions: (state: State) => state.positions,
    // the saved position that saving one more would replace, null while there is room
    replacedPosition: (state: State) => replacedPosition(state.positions),
    variant: (state: State) => state.variant,
    // the game once won, null before
    win: (state: State) => state.win,
    // the places for the completed sequences
    sequenceCount: (state: State) => sequenceCountOf(state.table),
    // what is kept to resume the game, every move included so that all of them can still be undone
    savedGame: (state: State): SavedSpiderGame => ({
        table: state.table,
        history: state.history,
        moveCount: state.moveCount,
        positions: state.positions,
        elapsedMs: state.elapsedMs,
        seed: state.seed,
        usedUndo: state.usedUndo,
        usedHint: state.usedHint,
    }),
    // the won deal can be dealt again when its seed is known
    canReplay: (state: State) => state.seed !== null,
    // the deal to deal again
    replayDeal: (state: State) => ({...state.variant, seed: state.seed ?? undefined}),
    // the moves played and not undone, which grows with each move and shrinks with each undo
    playedCount: (state: State) => state.history.length,
    // the time of the game is measured, unless it was started before the time was measured
    isTimed: (state: State) => state.elapsedMs !== null,
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
