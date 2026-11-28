import {
    areValidSeats,
    defaultSeats,
    type GameDefinition,
    isCardCountAvailable,
    isSuitCountAvailable,
    type SeatKind,
    soloSeats,
} from "../../../model/games.model.ts";
import {DEFAULT_SETTINGS, type Settings} from "../../../services/settings.service.ts";

// The choices of the setup screen, shared by every game: the game definition says what can be chosen

export const MAX_NAME_LENGTH = 16;

export type SetupState = {
    game: GameDefinition,
    seats: SeatKind[],
    cardCount: number,
    suitCount: number,
    // the names typed for each seat, shared by all the games
    playerNames: string[],
};

// ignore stored names that are not text, such as a value written by hand
const validNames = (names: unknown): string[] => Array.isArray(names)
    ? names.map(name => typeof name === "string" ? name.slice(0, MAX_NAME_LENGTH) : "")
    : [];

// the stored card count of the game, or its default when it is no longer offered
const validCardCount = (game: GameDefinition, cardCounts: unknown): number => {
    const stored: unknown = (cardCounts as Partial<Record<string, unknown>> | null | undefined)?.[game.id];
    return typeof stored === "number" && game.cardCountOptions.includes(stored)
        ? stored
        : DEFAULT_SETTINGS.cardCounts[game.id] ?? game.cardCountOptions.at(0) ?? 0;
};

// the given number of suits, or the largest one that can be played with this number of cards
export const availableSuitCount = (game: GameDefinition, cardCount: number, suitCount: number): number =>
    isSuitCountAvailable(game, cardCount, suitCount)
        ? suitCount
        : [...game.suitCountOptions].reverse().find(option => isSuitCountAvailable(game, cardCount, option)) ?? suitCount;

// the given number of cards when each player gets enough of them, otherwise the next larger one that does,
// or the largest one that does
export const availableCardCount = (game: GameDefinition, cardCount: number, playerCount: number): number => {
    const available = game.cardCountOptions.filter(option => isCardCountAvailable(game, option, playerCount));
    if (available.includes(cardCount)) return cardCount;
    return available.find(option => option > cardCount) ?? available.at(-1) ?? cardCount;
};

export const createSetupState = (game: GameDefinition, {cardCounts, suitCount, seats, playerNames}: Settings): SetupState => {
    const storedSeats: unknown = (seats as Partial<Record<string, unknown>> | null | undefined)?.[game.id];
    // ignore stored seats that the game no longer allows
    const validSeats = areValidSeats(game, storedSeats) ? storedSeats : defaultSeats(game);
    const cardCount = availableCardCount(game, validCardCount(game, cardCounts), validSeats.length);
    return {
        game,
        seats: validSeats,
        cardCount,
        suitCount: availableSuitCount(game, cardCount, game.suitCountOptions.includes(suitCount) ? suitCount : DEFAULT_SETTINGS.suitCount),
        playerNames: validNames(playerNames),
    };
};

// a choice that the game does not allow leaves the state as it is
export const withCardCount = (state: SetupState, cardCount: number): SetupState =>
    isCardCountAvailable(state.game, cardCount, state.seats.length)
        ? {...state, cardCount, suitCount: availableSuitCount(state.game, cardCount, state.suitCount)}
        : state;

export const withSuitCount = (state: SetupState, suitCount: number): SetupState =>
    isSuitCountAvailable(state.game, state.cardCount, suitCount) ? {...state, suitCount} : state;

// one human against the computer, or 2 humans or more: the number of cards follows when it is too small for them
export const withHumanCount = (state: SetupState, humanCount: number): SetupState => {
    if (!state.game.soloOrHumans || humanCount < 1 || humanCount > state.game.maxPlayers) return state;
    const seats = soloSeats(humanCount);
    return {...state, seats, cardCount: availableCardCount(state.game, state.cardCount, seats.length)};
};

// the names of the seats that this game does not show are kept
export const withPlayerName = (names: string[], index: number, name: string): string[] => {
    const playerNames = [...names];
    while (playerNames.length < index) playerNames.push("");
    playerNames[index] = name.slice(0, MAX_NAME_LENGTH);
    return playerNames;
};

export const withRenamedPlayer = (state: SetupState, index: number, name: string): SetupState =>
    index < 0 || index >= state.game.maxPlayers ? state : {...state, playerNames: withPlayerName(state.playerNames, index, name)};

// what the setup screen shows, read from its state
export const setupView = (state: SetupState) => {
    const {game, seats, cardCount} = state;
    const playerCount = seats.length;
    return {
        gameId: game.id,
        seats,
        cardCount,
        cardCountOptions: game.cardCountOptions,
        suitCount: state.suitCount,
        suitCountOptions: game.suitCountOptions,
        // what each option changes, null when the game does not say
        cardCountHints: game.cardCountOptions.map(option => game.cardCountHints?.[option] ?? null),
        suitCountHints: game.suitCountOptions.map(option => game.suitCountHints?.[option] ?? null),
        // whether each number of suits can be played with the chosen number of cards
        availableSuitCounts: game.suitCountOptions.map(option => isSuitCountAvailable(game, cardCount, option)),
        playerCount,
        // the players are chosen as one human against the computer, or a number of humans
        isSoloOrHumans: game.soloOrHumans ?? false,
        isSolo: seats.includes("computer"),
        // the choices of players: 1 for one human against the computer, then 2 humans and more
        humanCountOptions: Array.from({length: game.maxPlayers}, (_, i) => i + 1),
        humanCount: seats.filter(seat => seat === "human").length,
        // whether each number of cards gives enough cards to each player
        availableCardCounts: game.cardCountOptions.map(option => isCardCountAvailable(game, option, playerCount)),
        cardsPerPlayer: Math.floor(cardCount / playerCount),
        setAsideCount: cardCount % playerCount,
        // the name typed for each seat, "" when none was typed
        playerNames: seats.map((_, index) => state.playerNames[index] ?? ""),
        // the name shown for each seat during the game, null for a seat named after its number
        seatNames: seats.map((_, index) => state.playerNames[index]?.trim() || null),
    };
};
export type SetupView = ReturnType<typeof setupView>;
