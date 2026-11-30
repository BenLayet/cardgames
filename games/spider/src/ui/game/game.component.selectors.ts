import type {Selectors} from "@cardgames/table-kit/state/store.ts";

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
} from "../../domain/spider.model.ts";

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
    canUndo: (state: State) => state.history.length > 0 && !state.gameEnded && state.solution === null,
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
    seed: (state: State) => state.seed,
    // the solution can be shown when the deal is known, until the game ends
    canShowSolution: (state: State) => state.seed !== null && !state.gameEnded && state.solution === null,
    isShowingSolution: (state: State) => state.solution !== null,
    isSearchingSolution: (state: State) => state.solution !== null && state.solution.steps === null,
    isSolutionMissing: (state: State) => state.solution?.steps?.length === 0,
    solutionStepCount: (state: State) => state.solution?.steps?.length ?? 0,
    solutionPlayed: (state: State) => state.solution?.played ?? 0,
    // the step that Next plays, null before the solution is found and after its last step
    nextSolutionStep: (state: State) => state.solution?.steps?.[state.solution.played] ?? null,
    canPlayNextStep: (state: State) => !state.gameEnded && (state.solution?.played ?? 0) < (state.solution?.steps?.length ?? 0),
    canTakeBackStep: (state: State) => !state.gameEnded && (state.solution?.played ?? 0) > 0,
} satisfies Selectors<State>;
