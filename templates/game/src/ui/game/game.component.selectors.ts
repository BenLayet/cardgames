import type {State} from "./game.component.state.ts";
import type {Selectors} from "@cardgames/table-kit/state/store.ts";
import type {CardWithPlacement} from "@cardgames/game-api/deck.model.ts";
import {canPlay, isOver, scores, winners} from "../../domain/__folder__.model.ts";
import type {Saved__Name__Game} from "../../domain/__folder__-save.service.ts";

// where the cards lie on the table: the stock, and one pile for each seat
export type __Name__StackLocation = "stock" | `pile${number}`;
// the piles are a little messy, 3° at most on each side (CLAUDE.md §4)
const MESSY_LEVEL = 6;

const hasGameEnded = (state: State) => state.game !== null && isOver(state.game);
export const selectors = {
    isDealt: (state: State) => state.game !== null,
    seatCount: (state: State) => state.playerNames.length,
    playerNames: (state: State) => state.playerNames,
    turn: (state: State) => state.game?.turn ?? 0,
    canDraw: (state: State) => state.game !== null && canPlay(state.game, {type: "draw"}),
    canPass: (state: State) => state.game !== null && canPlay(state.game, {type: "pass"}),
    scores: (state: State) => state.game === null ? [] : scores(state.game),
    winners: (state: State) => state.game === null ? [] : winners(state.game),
    hasPlayed: (state: State) => state.moveCount > 0,
    hasGameEnded,
    isRestored: (state: State) => state.isRestored,
    // every card on the table, in its stack: the view moves a card that changes stack (CLAUDE.md §7)
    cardsWithLocation: (state: State): CardWithPlacement<__Name__StackLocation>[] => {
        const {game} = state;
        if (game === null) return [];
        return [
            ...game.stock.map((card, index) => ({
                card,
                placement: {faceUp: false, stackLocation: "stock" as const, stackIndex: 0, index, messyLevel: MESSY_LEVEL},
            })),
            ...game.piles.flatMap((pile, seat) => pile.map((card, index) => ({
                card,
                placement: {faceUp: true, stackLocation: `pile${seat}` as const, stackIndex: 0, index, messyLevel: MESSY_LEVEL},
            }))),
        ];
    },
    savedGame: (state: State): Saved__Name__Game | null => state.game === null ? null : {
        game: state.game, seed: state.seed, playerNames: state.playerNames, moveCount: state.moveCount,
    },
} satisfies Selectors<State>;
