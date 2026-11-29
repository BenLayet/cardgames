import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import type {State} from "./game.component.state.ts";
import {canFlip, isOver, isWaitingToHide, type MemoryMove, winners} from "../../../../model/memory.model.ts";
import type {CardWithPlacement} from "../../../../model/deck.model.ts";
import type {SavedMemoryGame} from "../../../../services/memory-save.service.ts";

// where the cards lie on a Memory table: each place of the grid
export type MemoryStackLocation = `place${number}`;
// the cards lie tilted as the other piles, 3° at most on each side (CLAUDE.md §4)
const MESSY_LEVEL = 6;

const hasGameEnded = (state: State) => state.game !== null && isOver(state.game);
const waitingToHide = (state: State) => state.game !== null && isWaitingToHide(state.game);
export const selectors = {
    isDealt: (state: State) => state.game !== null,
    seatCount: (state: State) => state.playerNames.length,
    // a single player, counting their attempts
    isSolo: (state: State) => state.playerNames.length === 1,
    playerNames: (state: State) => state.playerNames,
    turn: (state: State) => state.game?.turn ?? 0,
    pairs: (state: State) => state.game?.pairs ?? [],
    attempts: (state: State) => state.game?.attempts ?? [],
    pairCount: (state: State) => (state.game?.cards.length ?? 0) / 2,
    foundPairCount: (state: State) => (state.game?.pairs ?? []).reduce((sum, count) => sum + count, 0),
    // the seat that found each place, null while it lies face down
    owners: (state: State) => state.game?.owners ?? [],
    // the cards turned over in this turn
    flippedCount: (state: State) => state.game?.flipped.length ?? 0,
    isWaitingToHide: waitingToHide,
    lastMoveFoundPair: (state: State) => state.lastMoveFoundPair,
    hasPlayed: (state: State) => state.moveCount > 0,
    moveCount: (state: State) => state.moveCount,
    hasGameEnded,
    winners: (state: State) => state.game === null ? [] : winners(state.game),
    isRestored: (state: State) => state.isRestored,
    variant: (state: State) => state.variant,
    seed: (state: State) => state.seed,
    // what a tap on each place does: turns its card over, turns back two cards that do not match, or nothing
    clickMoves: (state: State): (MemoryMove | null)[] => {
        const {game} = state;
        if (game === null) return [];
        if (isWaitingToHide(game)) return game.cards.map(() => ({type: "hide"}));
        return game.cards.map((_, index) => canFlip(game, index) ? {type: "flip", index} : null);
    },
    // every card in its place of the grid, face up once turned over or found
    cardsWithLocation: (state: State): CardWithPlacement<MemoryStackLocation>[] => {
        const {game} = state;
        if (game === null) return [];
        return game.cards.map((card, index) => ({
            card,
            placement: {
                faceUp: game.flipped.includes(index) || game.owners[index] !== null,
                stackLocation: `place${index}`, stackIndex: 0, index: 0, messyLevel: MESSY_LEVEL,
            },
        }));
    },
    savedGame: (state: State): SavedMemoryGame | null => state.game === null ? null : {
        game: state.game, seed: state.seed, isSolo: state.playerNames.length === 1, playerNames: state.playerNames, moveCount: state.moveCount,
    },
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
