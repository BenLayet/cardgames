import type {ExtractComponentValuesContract, Selectors} from "@softer-components/types";

import {isCardCountAvailable, isSuitCountAvailable} from "../../../model/games.model.ts";
import type {State} from "./setup.component.state.ts";

const playerCount = (state: State) => state.seats.length;
// the cards dealt: the deck and the jokers added to it
const dealtCount = (state: State) => state.cardCount + (state.choices.jokers ?? 0);
export const selectors = {
    gameId: (state: State) => state.game.id,
    seats: (state: State) => state.seats,
    cardCount: (state: State) => state.cardCount,
    cardCountOptions: (state: State) => state.game.cardCountOptions,
    suitCount: (state: State) => state.suitCount,
    suitCountOptions: (state: State) => state.game.suitCountOptions,
    // what each option changes, null when the game does not say
    cardCountHints: (state: State) => state.game.cardCountOptions.map(option => state.game.cardCountHints?.[option] ?? null),
    suitCountHints: (state: State) => state.game.suitCountOptions.map(option => state.game.suitCountHints?.[option] ?? null),
    // whether each number of suits can be played with the chosen number of cards
    availableSuitCounts: (state: State) => state.game.suitCountOptions.map(option => isSuitCountAvailable(state.game, state.cardCount, option)),
    playerCount,
    // the players are chosen as one human against the computer, or a number of humans
    isSoloOrHumans: (state: State) => state.game.soloOrHumans ?? false,
    // each seat but the first one is chosen as a human or the computer
    isMixedSeats: (state: State) => state.game.mixedSeats ?? false,
    seatCountOptions: (state: State) => Array.from({length: state.game.maxPlayers - state.game.minPlayers + 1}, (_, i) => state.game.minPlayers + i),
    // the number of each computer among the computers, null for a human
    computerNumbers: (state: State) => {
        let count = 0;
        return state.seats.map(seat => seat === "computer" ? ++count : null);
    },
    computerCount: (state: State) => state.seats.filter(seat => seat === "computer").length,
    isSolo: (state: State) => state.seats.includes("computer"),
    // a single human, alone or against the computer: no name to type
    isSingleHuman: (state: State) => state.seats.filter(seat => seat === "human").length === 1,
    hasComputer: (state: State) => state.game.computerOpponents,
    // the cards lie on the table for everyone: they are not shared between the players
    isDeckShared: (state: State) => state.game.cardsShared ?? false,
    // the choices of players: 1 for one human against the computer, then 2 humans and more
    humanCountOptions: (state: State) => Array.from({length: state.game.maxPlayers}, (_, i) => i + 1),
    humanCount: (state: State) => state.seats.filter(seat => seat === "human").length,
    // whether each number of cards gives enough cards to each player
    availableCardCounts: (state: State) => state.game.cardCountOptions.map(option => isCardCountAvailable(state.game, option, playerCount(state))),
    cardsPerPlayer: (state: State) => Math.floor(dealtCount(state) / playerCount(state)),
    setAsideCount: (state: State) => dealtCount(state) % playerCount(state),
    // the other options, each with its values and the chosen one
    choices: (state: State) => state.choices,
    choiceGroups: (state: State) => (state.game.choices ?? []).map(({id, options}) => ({id, options, value: state.choices[id] ?? options[0]})),
    // the name typed for each seat, "" when none was typed
    playerNames: (state: State) => state.seats.map((_, index) => state.playerNames[index] ?? ""),
    // the name shown for each seat during the game, null for a seat named after its number
    seatNames: (state: State) => state.seats.map((_, index) => state.playerNames[index]?.trim() || null),
} satisfies Selectors<State>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
