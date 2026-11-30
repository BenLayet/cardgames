import type {SolutionStep} from "../../domain/spider-solver.ts";
import type {SpiderWin} from "../../domain/spider-records.model.ts";
import {type CardPosition, EMPTY_TABLE, type SavedPosition, type SpiderVariant, type Table} from "../../domain/spider.model.ts";

export const initialState = {
    table: EMPTY_TABLE,
    // the tables before each move, the last one is restored by an undo
    history: [] as Table[],
    // the first of the cards chosen by a click when they can go to several columns
    selected: null as CardPosition | null,
    // which of the hints is shown, none until the hint button is pressed
    hintIndex: null as number | null,
    moveCount: 0,
    // the positions saved by the player to go back to them, the oldest first
    positions: [] as SavedPosition[],
    // the number of suits and of cards of the game, which has its own save
    variant: {suitCount: 1, cardCount: 104} as SpiderVariant,
    gameEnded: false,
    // the game once won, with when it was won, to rank it among the best ones
    win: null as SpiderWin | null,
    // the time played before the game was dealt or resumed, which the stopwatch goes on from;
    // null for a game started before the time was measured
    elapsedMs: 0 as number | null,
    // the seed of the deal, to deal it again; null for a game dealt before it was kept
    seed: null as number | null,
    // what helped the player, for the achievements: an undo (or a saved position taken back), a hint
    usedUndo: false,
    usedHint: false,
    // the player gave up to see the solution, shown from the deal: the game is lost, it is no longer kept nor ranked
    solution: null as null | {
        // the steps that win the deal, null while they are searched for, and empty when none was found
        steps: SolutionStep[] | null,
        // the steps played so far
        played: number,
    },
};

export type State = typeof initialState;
