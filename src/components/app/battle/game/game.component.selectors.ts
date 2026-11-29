import type {SavedBattleGame} from "../../../../services/battle-save.service.ts";
import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import type {BattleStackLocation, State} from "./game.component.state.ts";
import type {Card, CardWithPlacement} from "../../../../model/deck.model.ts";
import {TILT_DEG} from "./game.component.layout.ts";
import {
    areCardsOnTable,
    cardCount,
    gameWinner,
    haveAllContendersPlayed,
    isGameOver,
    isInGame,
    isTopLayerHidden,
    roundLeader,
    roundsLeft,
} from "./game.component.rules.ts";

// a battle is going on: more than one player is tied, and the round has no winner yet
const isBattleGoingOn = (state: State) => state.battleCount > 0 && state.roundWinner === null;

// the round is won and its cards are still on the table
const isWaitingForCollection = (state: State) => state.roundWinner !== null && areCardsOnTable(state) && !state.gameEnded;

// a messy level is the full range of the tilt, from one side to the other
const MESSY_LEVEL = 2 * TILT_DEG;

// How each stack of a seat is drawn on the table: the cards played lie over the piles
const cardsWithLocation = (state: State): CardWithPlacement<BattleStackLocation>[] =>
    state.seats.flatMap((seat, seatIndex) => [
        ...seat.pile.map((card, index) => ({
            card,
            placement: {stackLocation: `seat${seatIndex}Pile` as const, stackIndex: 1, index, faceUp: false, messyLevel: MESSY_LEVEL},
        })),
        ...seat.played.map((card, index) => ({
            card,
            // the cards of a battle are piled on each other
            placement: {stackLocation: `seat${seatIndex}Played` as const, stackIndex: 3, index, faceUp: seat.playedUp[index], messyLevel: MESSY_LEVEL},
        })),
    ]);

// the card that won the round, while it is on the table: the face up card on top of the winner's stack,
// as long as no layer has been collected (the winner laid one card, then two more for each battle)
const winningCard = (state: State): Card | null => {
    if (state.roundWinner === null) return null;
    const {played, playedUp} = state.seats[state.roundWinner];
    const top = played.length - 1;
    return top === 2 * state.battleCount && playedUp[top] ? played[top] : null;
};

const savedGame = (state: State): SavedBattleGame => ({
    seats: state.seats.map(({pile, played, playedUp, rank, eliminatedRound}) => ({pile, played, playedUp, rank, eliminatedRound})),
    contenders: state.contenders,
    step: state.step,
    battleCount: state.battleCount,
    roundNumber: state.roundNumber,
    lastRoundWinner: state.lastRoundWinner,
    lastWonCount: state.lastWonCount,
    setAsideCount: state.setAsideCount,
    hasPlayed: state.hasPlayed,
    isSolo: state.isSolo,
    playerNames: state.playerNames,
    dealSeed: state.dealSeed,
    roundLimit: state.roundLimit,
    stats: state.stats,
});

// What is told at the end of a game: the rounds played, the battles, the longest one, the most cards won in one round,
// and the winner who came back from the fewest cards
const COMEBACK_PART = 0.15;
const endStats = (state: State) => {
    const totalCards = state.seats.reduce((count, seat) => count + seat.pile.length + seat.played.length, 0);
    const winner = state.seats.findIndex(seat => seat.rank === 1);
    const lowest = winner < 0 ? null : state.stats.lowest[winner] ?? null;
    const isComeback = lowest !== null && state.seats.filter(seat => seat.rank === 1).length === 1
        && lowest <= Math.max(2, Math.floor(totalCards * COMEBACK_PART));
    return {
        rounds: state.roundNumber - 1,
        battles: state.stats.battles,
        longestBattle: state.stats.longestBattle,
        biggestWin: state.stats.biggestWin,
        biggestWinner: state.stats.biggestWinner,
        comeback: isComeback ? {seat: winner, cards: lowest} : null,
    };
};

// what each seat shows on the table
export type SeatView = {
    name: string | null,
    cardCount: number,
    canPlay: boolean,
    isComputer: boolean,
    // tied on the highest card, in the battle
    isTied: boolean,
    // waiting, out of the battle: their cards stay on the table and go to the winner
    isDimmed: boolean,
    isRoundWinner: boolean,
    rank: number | null,
    eliminatedRound: number | null,
};
const seatViews = (state: State): SeatView[] => state.seats.map((seat, index) => ({
    name: state.isSolo ? null : state.playerNames[index] ?? null,
    cardCount: cardCount(seat),
    canPlay: seat.canPlay,
    isComputer: state.isSolo && index === 1,
    isTied: isBattleGoingOn(state) && state.contenders.includes(index),
    isDimmed: isBattleGoingOn(state) && isInGame(seat) && !state.contenders.includes(index),
    isRoundWinner: state.roundWinner === index,
    rank: seat.rank,
    eliminatedRound: seat.eliminatedRound,
}));

export const selectors = {
    seatCount: (state: State) => state.seats.length,
    seats: seatViews,
    canPlay: (state: State) => state.seats.map(seat => seat.canPlay),
    haveAllPlayed: haveAllContendersPlayed,
    // the cards are turned over once every contender has laid a face up card
    shouldCardsBeShown: (state: State) => haveAllContendersPlayed(state) && state.step === "up",
    // after the face down cards of a battle, nothing is shown: the face up cards come next
    isFaceDownStep: (state: State) => state.step === "down",
    hasRoundLeader: (state: State) => roundLeader(state) !== null,
    // the other players of a battle have no card left
    isBattleWonByDefault: (state: State) => state.step === "down" && state.contenders.length === 1 && state.roundWinner === null && areCardsOnTable(state),
    // no player of a battle has a card left
    isBattleLostByAll: (state: State) => state.step === "down" && state.contenders.length === 0 && areCardsOnTable(state),
    // the round is won: the players send the cards to the winner layer by layer, turning over a face down layer first
    canRevealHiddenCards: (state: State) => isWaitingForCollection(state) && isTopLayerHidden(state),
    canCollectCards: (state: State) => isWaitingForCollection(state) && !isTopLayerHidden(state),
    // which step of the collection the table waits for: it changes with each step done, by a tap or on its own
    collectionStep: (state: State) => [
        state.roundNumber,
        state.seats.reduce((count, seat) => count + seat.played.length, 0),
        state.seats.reduce((count, seat) => count + seat.playedUp.filter(up => !up).length, 0),
    ].join(":"),
    isGameOver,
    hasGameWinner: (state: State) => gameWinner(state) !== null,
    // the seat of the winner once the game has ended, null on a tie
    gameWinner: (state: State) => {
        const winners = state.seats.flatMap((seat, index) => seat.rank === 1 ? [index] : []);
        return state.gameEnded && winners.length === 1 ? winners[0] : null;
    },
    isTiedGame: (state: State) => state.gameEnded && state.seats.filter(seat => seat.rank === 1).length !== 1,
    // the seats from the first place to the last, those sharing a place in the order of the table
    ranking: (state: State) => state.seats.map((_, index) => index)
        .sort((a, b) => (state.seats[a].rank ?? 0) - (state.seats[b].rank ?? 0) || a - b),
    hasGameEnded: (state: State) => state.gameEnded,
    battleCount: (state: State) => isBattleGoingOn(state) ? state.battleCount : 0,
    cardsWithLocation,
    isSolo: (state: State) => state.isSolo,
    isRestored: (state: State) => state.isRestored,
    playerNames: (state: State) => state.playerNames,
    roundWinner: (state: State) => state.roundWinner,
    winningCard,
    lastRoundWinner: (state: State) => state.lastRoundWinner,
    lastWonCount: (state: State) => state.lastWonCount,
    roundNumber: (state: State) => state.roundNumber,
    areCardsOnTable,
    hasPlayed: (state: State) => state.hasPlayed,
    // the rounds left in a quick game, the current one included; null for a game played to the end
    roundsLeft,
    // the cards each player holds, told only once the game has ended (#165)
    endCardCounts: (state: State) => state.gameEnded ? state.seats.map(cardCount) : null,
    endStats,
    savedGame,
    variant: (state: State) => state.variant,
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
