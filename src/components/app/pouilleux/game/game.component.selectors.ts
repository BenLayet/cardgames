import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import type {State} from "./game.component.state.ts";
import {isOver, target, viewOf} from "../../../../model/pouilleux.model.ts";
import {type Card, rankValue, type Rank} from "../../../../model/deck.model.ts";
import type {SavedPouilleuxGame} from "../../../../services/pouilleux-save.service.ts";

const isComputer = (state: State, seat: number) => state.seats[seat] === "computer";
const humanCount = (state: State) => state.seats.filter(seat => seat === "human").length;
const turn = (state: State) => state.game?.turn ?? 0;
const hasGameEnded = (state: State) => state.game !== null && isOver(state.game);
// a single human, against computers: their hand is always shown and the texts speak to them
const isSingleHuman = (state: State) => humanCount(state) === 1;
// the seat whose hand is shown at the bottom: the single human, or the human whose turn it is,
// or during a computer's turn the next human to play
const viewer = (state: State) => {
    if (isSingleHuman(state)) return state.seats.indexOf("human");
    const count = state.seats.length;
    for (let step = 0; step < count; step++) {
        const seat = (turn(state) + step) % count;
        if (!isComputer(state, seat)) return seat;
    }
    return 0;
};
// the hand at the bottom can be seen: with a single human always, between humans once its player shows it on their turn
const isHandVisible = (state: State) => isSingleHuman(state) || hasGameEnded(state) || (state.isHandShown && viewer(state) === turn(state));
const isPlaying = (state: State) => state.game !== null && !hasGameEnded(state);
// the human at the bottom plays now
const isViewerTurn = (state: State) => isPlaying(state) && viewer(state) === turn(state) && isHandVisible(state);
// the human at the bottom may lay their pairs: at any time when their hand is shown
const canLayPairs = (state: State) => isPlaying(state) && isHandVisible(state) && !isComputer(state, viewer(state));
const canDraw = (state: State) => isViewerTurn(state) && !(state.game?.hasDrawn ?? true);
const canEndTurn = (state: State) => isViewerTurn(state) && (state.game?.hasDrawn ?? false);

// the order the human holds their cards in: by rank, then ♠ ♥ ♣ ♦
const SUIT_ORDER = "SHCD";
const sortedHand = (hand: Card[]) => [...hand].sort((a, b) =>
    rankValue(a.charAt(0) as Rank) - rankValue(b.charAt(0) as Rank) || SUIT_ORDER.indexOf(a.charAt(1)) - SUIT_ORDER.indexOf(b.charAt(1)));

export const selectors = {
    isDealt: (state: State) => state.game !== null,
    seats: (state: State) => state.seats,
    seatCount: (state: State) => state.seats.length,
    playerNames: (state: State) => state.playerNames,
    isSingleHuman,
    turn,
    viewer,
    // whose hand the player whose turn it is draws from
    target: (state: State) => state.game === null ? null : target(state.game),
    hasDrawn: (state: State) => state.game?.hasDrawn ?? false,
    isComputerTurn: (state: State) => isPlaying(state) && isComputer(state, turn(state)),
    isHandVisible,
    isWaitingForHandover: (state: State) => !isSingleHuman(state) && !state.isHandShown && isPlaying(state) && !isComputer(state, turn(state)),
    isViewerTurn,
    canDraw,
    canLayPairs,
    canEndTurn,
    // the hand at the bottom, in the order its player holds it
    hand: (state: State): Card[] => sortedHand(state.game?.hands[viewer(state)] ?? []),
    selected: (state: State) => state.selected,
    isNotAPair: (state: State) => state.isNotAPair,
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
        game: state.game, seats: state.seats, playerNames: state.playerNames, moveCount: state.moveCount,
    },
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
