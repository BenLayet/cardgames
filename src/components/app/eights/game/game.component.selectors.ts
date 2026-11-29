import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import {COMPUTER_SEAT, type State} from "./game.component.state.ts";
import {canDraw, canPass, isEight, isValidMove, playableCards, topCard} from "../../../../model/eights.model.ts";
import type {Card} from "../../../../model/deck.model.ts";
import type {SavedEightsGame} from "../../../../services/eights-save.service.ts";

const isComputer = (state: State, seat: number) => state.isSolo && seat === COMPUTER_SEAT;
const turn = (state: State) => state.game?.turn ?? 0;
const hasGameEnded = (state: State) => state.game?.winner !== null && state.game !== null;
// the seat whose hand is shown at the bottom: the human against the computer, or the human whose turn it is
const viewer = (state: State) => state.isSolo ? 0 : turn(state);
// the hand at the bottom can be seen: against the computer always, between humans once its player shows it
const isHandVisible = (state: State) => state.isSolo || state.isHandShown || hasGameEnded(state);
// a human may play now: their turn, their hand shown
const canHumanPlay = (state: State) => state.game !== null && !hasGameEnded(state) && !isComputer(state, turn(state)) && isHandVisible(state);

export const selectors = {
    isDealt: (state: State) => state.game !== null,
    isSolo: (state: State) => state.isSolo,
    seatCount: (state: State) => state.playerNames.length,
    playerNames: (state: State) => state.playerNames,
    turn,
    viewer,
    isComputerTurn: (state: State) => state.game !== null && !hasGameEnded(state) && isComputer(state, turn(state)),
    isHandVisible,
    // between humans, the next player has to take the device and show their hand
    isWaitingForHandover: (state: State) => !state.isSolo && !state.isHandShown && state.game !== null && !hasGameEnded(state),
    hand: (state: State): Card[] => state.game?.hands[viewer(state)] ?? [],
    handCounts: (state: State) => state.game?.hands.map(hand => hand.length) ?? [],
    stockCount: (state: State) => state.game?.stock.length ?? 0,
    // the cards that can be laid now, by a human: none during the computer's turn or before the hand is shown
    playableCards: (state: State): Card[] => state.game !== null && canHumanPlay(state) ? playableCards(state.game) : [],
    canDraw: (state: State) => state.game !== null && canHumanPlay(state) && canDraw(state.game) && isValidMove(state.game, {type: "draw"}),
    canPass: (state: State) => state.game !== null && canHumanPlay(state) && canPass(state.game),
    canHumanPlay,
    // the card just drawn, which may be laid
    drawn: (state: State) => state.game?.drawn ?? null,
    topCard: (state: State) => state.game === null ? null : topCard(state.game),
    suit: (state: State) => state.game?.suit ?? "S",
    // an eight on top: the suit named with it is to follow
    isSuitNamed: (state: State) => state.game !== null && isEight(topCard(state.game)),
    lastMove: (state: State) => state.lastMove,
    hasPlayed: (state: State) => state.moveCount > 0,
    moveCount: (state: State) => state.moveCount,
    hasGameEnded,
    winner: (state: State) => state.game?.winner ?? null,
    isRestored: (state: State) => state.isRestored,
    variant: (state: State) => state.variant,
    // the hands, the stock and the discard pile, for the view to place every card
    game: (state: State) => state.game,
    savedGame: (state: State): SavedEightsGame | null => state.game === null ? null : {
        game: state.game, isSolo: state.isSolo, playerNames: state.playerNames, moveCount: state.moveCount,
    },
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
