import type {State} from "./game.component.state.ts";
import {
    canDealRow,
    destinationsOf,
    findHints,
    movableRunStart,
    replacedPosition,
    sequenceCountOf,
    stockRowCount,
} from "../../../../model/spider.model.ts";

// the columns where the selected cards can go
export const destinations = (state: State) => state.selected === null ? [] : destinationsOf(state.table, state.selected);

// What the table shows, read from the state of the game
export const gameView = (state: State) => ({
    table: state.table,
    columns: state.table.columns,
    // index of the first card that can be picked up in each column
    movableRunStarts: state.table.columns.map(movableRunStart),
    completed: state.table.completed,
    stockRowCount: stockRowCount(state.table),
    canDealRow: canDealRow(state.table),
    // the stock is not empty but a column is
    isDealBlocked: state.table.stock.length > 0 && !canDealRow(state.table),
    selected: state.selected,
    destinations: destinations(state),
    hint: (() => {
        if (state.hintIndex === null) return null;
        const hints = findHints(state.table);
        return hints[state.hintIndex % hints.length];
    })(),
    moveCount: state.moveCount,
    canUndo: state.history.length > 0 && !state.gameEnded,
    hasGameEnded: state.gameEnded,
    positions: state.positions,
    // the saved position that saving one more would replace, null while there is room
    replacedPosition: replacedPosition(state.positions),
    variant: state.variant,
    // the game once won, null before
    win: state.win,
    // the places for the completed sequences
    sequenceCount: sequenceCountOf(state.table),
    // the time of the game is measured, unless it was started before the time was measured
    isTimed: state.elapsedMs !== null,
});
export type GameView = ReturnType<typeof gameView>;
