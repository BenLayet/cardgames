import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import {COMPUTER_SEAT, type State} from "./game.component.state.ts";
import {isOver, target, viewOf} from "../../../../model/pouilleux.model.ts";
import type {Card} from "../../../../model/deck.model.ts";
import type {SavedPouilleuxGame} from "../../../../services/pouilleux-save.service.ts";

const isComputer = (state: State, seat: number) => state.isSolo && seat === COMPUTER_SEAT;
const turn = (state: State) => state.game?.turn ?? 0;
const hasGameEnded = (state: State) => state.game !== null && isOver(state.game);
// the seat whose hand is shown at the bottom: the human against the computer, or the human whose turn it is
const viewer = (state: State) => state.isSolo ? 0 : turn(state);
// the hand at the bottom can be seen: against the computer always, between humans once its player shows it
const isHandVisible = (state: State) => state.isSolo || state.isHandShown || hasGameEnded(state);
// a human may draw now: their turn, their hand shown
const canHumanPlay = (state: State) => state.game !== null && !hasGameEnded(state) && !isComputer(state, turn(state)) && isHandVisible(state);

export const selectors = {
    isDealt: (state: State) => state.game !== null,
    isSolo: (state: State) => state.isSolo,
    seatCount: (state: State) => state.playerNames.length,
    playerNames: (state: State) => state.playerNames,
    turn,
    viewer,
    // whose hand the player whose turn it is draws from
    target: (state: State) => state.game === null ? null : target(state.game),
    isComputerTurn: (state: State) => state.game !== null && !hasGameEnded(state) && isComputer(state, turn(state)),
    isHandVisible,
    isWaitingForHandover: (state: State) => !state.isSolo && !state.isHandShown && state.game !== null && !hasGameEnded(state),
    canHumanPlay,
    hand: (state: State): Card[] => state.game?.hands[viewer(state)] ?? [],
    handCounts: (state: State) => state.game?.hands.map(hand => hand.length) ?? [],
    pairCounts: (state: State) => state.game?.pairs.map(pairs => pairs.length / 2) ?? [],
    // the last card drawn, as the player at the bottom may see it
    lastDraw: (state: State) => state.game === null ? null : viewOf(state.game, viewer(state)).lastDraw,
    hasPlayed: (state: State) => state.moveCount > 0,
    moveCount: (state: State) => state.moveCount,
    hasGameEnded,
    loser: (state: State) => state.game?.loser ?? null,
    isRestored: (state: State) => state.isRestored,
    variant: (state: State) => state.variant,
    // the hands and the pairs, for the view to place every card
    game: (state: State) => state.game,
    savedGame: (state: State): SavedPouilleuxGame | null => state.game === null ? null : {
        game: state.game, isSolo: state.isSolo, playerNames: state.playerNames, moveCount: state.moveCount,
    },
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
