import type {StateUpdaters} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import {initialSeatState, initialState, type SeatState, type State} from "./game.component.state.ts";
import {areCardsOnTable, cardCount, highestContenders, isInGame, mustPlay, roundLeader, seatsInGame, topLayerDepth} from "./game.component.rules.ts";
import {type Card, seededRandom, shuffleDeck} from "../../../../model/deck.model.ts";
import {assertIsNotUndefined} from "../../../../utils/assert.functions.ts";
import {battleVariant} from "../../../../services/battle-save.service.ts";

// The helpers below change the state in place and return nothing,
// because a value returned by an updater would replace the whole state.
// a card is laid face up, at once, except the face down card of a battle
const playTopCard = (seat: SeatState, faceUp: boolean): void => {
    const card = seat.pile.pop();
    assertIsNotUndefined(card);
    seat.played.push(card);
    seat.playedUp.push(faceUp);
    seat.canPlay = false;
};
// the last card of each contender is face up (it already is, unless the game was saved by an older version)
const revealTopCards = (state: State): void => {
    state.contenders.forEach(index => {
        const upStates = state.seats[index].playedUp;
        if (upStates.length > 0) upStates[upStates.length - 1] = true;
    });
};
// the players left without any card leave the game, once the cards of the round they lost have been collected;
// those who leave in the same round share their place
const eliminatePlayers = (state: State): void => {
    const out = state.seats.filter(seat => isInGame(seat) && seat.pile.length === 0 && seat.played.length === 0);
    if (out.length === 0) return;
    const rank = seatsInGame(state).length - out.length + 1;
    out.forEach(seat => {
        seat.rank = rank;
        seat.eliminatedRound = state.roundNumber - 1;
    });
};
// a single player left in the game takes whatever lies on the table, so that the game ends;
// a game saved by an older version could be left with cards played after the last opponent was out (#195)
const giveTableToLastPlayer = (state: State): void => {
    const left = seatsInGame(state);
    if (left.length !== 1 || state.roundWinner !== null || !areCardsOnTable(state)) return;
    const cards = state.seats.flatMap(seat => seat.played);
    state.seats.forEach(seat => {
        seat.played = [];
        seat.playedUp = [];
    });
    state.seats[left[0]].pile = [...cards, ...state.seats[left[0]].pile];
};
// a different shuffle for each layer of each round of a deal
const layerSeed = (dealSeed: number, roundNumber: number, depth: number) =>
    (dealSeed + Math.imul(roundNumber, 0x9e3779b1) + Math.imul(depth, 0x85ebca6b)) | 0;
const newSeats = (piles: Card[][]): SeatState[] =>
    piles.map(pile => ({...initialSeatState, pile}));
// the players still in the game at its end are placed by the cards they hold, those with as many sharing a place;
// alone, the last player is first
const rankByCards = (state: State): void => {
    const left = seatsInGame(state);
    left.forEach(index => {
        state.seats[index].rank = 1 + left.filter(other => cardCount(state.seats[other]) > cardCount(state.seats[index])).length;
    });
};
// the fewest cards each player held at the end of a round, for the comeback told at the end
const noteLowest = (state: State): void => {
    state.stats.lowest = state.seats.map((seat, index) => {
        const before = state.stats.lowest[index] ?? null;
        if (!isInGame(seat)) return before;
        return before === null ? seat.pile.length : Math.min(before, seat.pile.length);
    });
};
const startRound = (state: State): void => {
    state.roundWinner = null;
    state.battleCount = 0;
    state.step = "up";
    state.contenders = seatsInGame(state);
};

export const stateUpdaters: StateUpdaters<Contract, State> = {
    dealRequested: ({payload: {isSolo, playerNames, playerCount, cardCount, rounds, jokers}}) =>
        ({...initialState, isSolo, playerNames, variant: battleVariant(isSolo, playerCount, cardCount, {rounds, jokers})}),
    restoreRequested: ({state, payload: {isSolo, playerNames, cardCount, rounds, jokers}}) => {
        state.variant = battleVariant(isSolo, isSolo ? 2 : playerNames.length, cardCount, {rounds, jokers});
    },
    dealCompleted: ({state, payload: {piles, setAsideCount, dealSeed, roundLimit}}) => {
        state.seats = newSeats(piles);
        state.setAsideCount = setAsideCount;
        state.dealSeed = dealSeed ?? null;
        state.roundLimit = roundLimit ?? 0;
        state.stats = {...state.stats, lowest: piles.map(pile => pile.length)};
        startRound(state);
    },
    gameRestored: ({state, payload}) => ({
        ...initialState,
        ...payload,
        variant: state.variant,
        seats: payload.seats.map(seat => ({...initialSeatState, ...seat, canPlay: false})),
        isRestored: true,
    }),
    playerPlayed: ({state, payload: index}) => {
        playTopCard(state.seats[index], state.step === "up");
        state.hasPlayed = true;
    },
    // the players without cards leave the game, then each contender who has to lay a card can play it
    readyForNextCards: ({state}) => {
        eliminatePlayers(state);
        giveTableToLastPlayer(state);
        state.contenders = state.contenders.filter(index => isInGame(state.seats[index]));
        // in a battle, a contender without any card loses it
        if (state.step === "down") state.contenders = state.contenders.filter(index => state.seats[index].pile.length > 0);
        state.seats.forEach((seat, index) => {
            seat.canPlay = mustPlay(state, index);
        });
    },
    // after the face down cards of a battle come the face up ones
    stepCompleted: ({state}) => {
        state.step = "up";
    },
    suspenseCompleted: ({state}) => revealTopCards(state),
    // only the players tied on the highest card play the battle
    tieOccurred: ({state}) => {
        state.contenders = highestContenders(state);
        state.step = "down";
        state.battleCount++;
        if (state.battleCount === 1) state.stats.battles++;
        state.stats.longestBattle = Math.max(state.stats.longestBattle, state.battleCount);
    },
    // the highest card wins, or the last contender left in a battle
    roundWon: ({state}) => {
        const winner = state.contenders.length === 1 ? state.contenders[0] : roundLeader(state);
        if (winner === null) throw new Error("A round can only be won by a single player");
        state.roundWinner = winner;
        state.lastRoundWinner = winner;
        // nobody lays a card while the cards of the round are collected (#195)
        state.seats.forEach(seat => {
            seat.canPlay = false;
        });
        state.lastWonCount = state.seats.reduce((count, seat) => count + seat.played.length, 0);
        if (state.lastWonCount > state.stats.biggestWin) {
            state.stats.biggestWin = state.lastWonCount;
            state.stats.biggestWinner = winner;
        }
    },
    // the cards of the round are collected layer by layer, from the top;
    // a layer of face down cards is turned over first, all at once
    hiddenCardsRevealed: ({state}) => {
        const depth = topLayerDepth(state);
        state.seats.forEach(seat => {
            if (seat.playedUp.length === depth) seat.playedUp[depth - 1] = true;
        });
    },
    // the top layer goes under the pile of the winner, shuffled
    layerCollected: ({state}) => {
        const winner = state.roundWinner;
        if (winner === null) throw new Error("The cards can only be collected once the round has a winner");
        const depth = topLayerDepth(state);
        const layer = state.seats.flatMap(seat => {
            if (seat.played.length !== depth) return [];
            const card = seat.played.pop();
            seat.playedUp.pop();
            return card ? [card] : [];
        });
        const won = state.dealSeed === null ? layer : shuffleDeck(layer, seededRandom(layerSeed(state.dealSeed, state.roundNumber, depth)));
        state.seats[winner].pile = [...won, ...state.seats[winner].pile];
    },
    // no player of the battle has a card left: nobody can win the cards of the round
    cardsSetAside: ({state}) => {
        state.setAsideCount += state.seats.reduce((count, seat) => count + seat.played.length, 0);
        state.seats.forEach(seat => {
            seat.played = [];
            seat.playedUp = [];
        });
    },
    roundCompleted: ({state}) => {
        state.roundNumber++;
        noteLowest(state);
        startRound(state);
    },
    gameWon: ({state}) => rankByCards(state),
    gameTied: ({state}) => rankByCards(state),
    gameEnded: ({state}) => {
        state.gameEnded = true;
        state.seats.forEach(seat => {
            seat.canPlay = false;
        });
    },
    playAgainRequested: ({state}) => ({...initialState, isSolo: state.isSolo, playerNames: state.playerNames, variant: state.variant}),
};
