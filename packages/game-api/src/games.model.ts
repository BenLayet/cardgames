
export type SeatKind = "human" | "computer";

export const GAME_IDS = ["bataille", "memory", "huitAmericain", "batailleCorse", "spider", "crapette", "pouilleux"] as const;
export type GameId = (typeof GAME_IDS)[number];

// What the home page and the setup screen need to know about a game
export type GameDefinition = {
    id: GameId;
    minPlayers: number;
    maxPlayers: number;
    // whether the other seats can be played by the computer
    computerOpponents: boolean;
    // false while the game is not playable yet
    available: boolean;
    // deck sizes offered on the setup screen, none when the game always uses the same deck
    cardCountOptions: number[];
    // numbers of suits offered on the setup screen, none when the game does not let the player choose
    suitCountOptions: number[];
    // the numbers of suits that cannot be chosen with a number of cards
    unavailableSuitCounts?: Partial<Record<number, readonly number[]>>;
    // the players are either one human alone ("solo": against the computer when it can play), or only humans
    soloOrHumans?: boolean;
    // each seat but the first one, always a human, can be a human or the computer, in any mix
    mixedSeats?: boolean;
    // the number of players offered first, when it is not the smallest one
    defaultPlayers?: number;
    // the cards lie on the table for all the players instead of being dealt to them: no share is shown on the setup screen
    cardsShared?: boolean;
    // the smallest number of cards dealt to each player: the deck sizes that give fewer cannot be chosen
    minCardsPerPlayer?: number;
    // what each number of cards or of suits changes, shown under it on the setup screen
    cardCountHints?: Partial<Record<number, OptionHint>>;
    suitCountHints?: Partial<Record<number, OptionHint>>;
    // the other options of the setup screen, in their order
    choices?: readonly ChoiceDefinition[];
};
// An option of the setup screen beyond the players, the cards and the suits: its values, the first one by default;
// see "choices" in the translations for their names
export type ChoiceId = "rounds" | "jokers" | "clock";
export type ChoiceDefinition = { id: ChoiceId, options: readonly number[] };
export type Choices = Partial<Record<ChoiceId, number>>;
// the value of each choice of a game: the given one when the game offers it, otherwise its first option
export const validChoices = (game: GameDefinition, given: unknown): Choices => {
    const stored = (typeof given === "object" && given !== null ? given : {}) as Partial<Record<string, unknown>>;
    return Object.fromEntries((game.choices ?? []).map(({id, options}) => {
        const value = stored[id];
        return [id, typeof value === "number" && options.includes(value) ? value : options[0]];
    }));
};
// see "optionHints" in the translations
export type OptionHint = "long" | "medium" | "short" | "easy" | "normal" | "hard";
export const isSuitCountAvailable = (game: GameDefinition, cardCount: number, suitCount: number) =>
    game.suitCountOptions.includes(suitCount) && !(game.unavailableSuitCounts?.[cardCount]?.includes(suitCount) ?? false);


// the first seat is always a human, the others are the computer when it can play
export const defaultSeats = (game: GameDefinition, playerCount = game.defaultPlayers ?? game.minPlayers): SeatKind[] =>
    Array.from({length: playerCount}, (_, i) => i > 0 && game.computerOpponents ? "computer" : "human");

// the seats for another number of players: the first ones are kept, the new ones are the computer
export const resizedSeats = (seats: SeatKind[], playerCount: number): SeatKind[] =>
    Array.from({length: playerCount}, (_, i) => seats[i] ?? (i === 0 ? "human" : "computer"));

// one human, against the computer when the game has it, or only humans
export const soloSeats = (humanCount: number, computerOpponents = true): SeatKind[] =>
    humanCount <= 1 && computerOpponents ? ["human", "computer"] : Array.from({length: Math.max(humanCount, 1)}, () => "human");

// whether each player gets enough cards from a deck of this size
export const isCardCountAvailable = (game: GameDefinition, cardCount: number, playerCount: number) =>
    game.cardCountOptions.includes(cardCount) && Math.floor(cardCount / playerCount) >= (game.minCardsPerPlayer ?? 0);

export const areValidSeats = (game: GameDefinition, seats: unknown): seats is SeatKind[] =>
    Array.isArray(seats)
    && (!game.soloOrHumans || seats.every(s => s === "human") || (seats.length === 2 && seats[1] === "computer"))
    && seats.length >= game.minPlayers
    && seats.length <= game.maxPlayers
    && seats[0] === "human"
    && seats.every(s => s === "human" || (s === "computer" && game.computerOpponents));
