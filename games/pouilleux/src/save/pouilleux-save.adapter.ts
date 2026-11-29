import {DECK} from "@cardgames/game-api/deck.model.ts";
import {LocalStorageVariantStore} from "@cardgames/table-kit/adapters/local-storage-variant-store.ts";
import {POUILLEUX_MAX_SEATS, type PouilleuxGame} from "../domain/pouilleux.model.ts";
import type {SeatKind} from "@cardgames/game-api/games.model.ts";
import type {PouilleuxSaveService, PouilleuxVariant, SavedPouilleuxGame} from "../domain/pouilleux-save.service.ts";

// version 2: the players lay their pairs themselves, the seats mix humans and computers
const VERSION = 2;
// the deck of the game: the jack of clubs is taken out
const GAME_CARD_COUNT = 51;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const CARDS: unknown[] = [...DECK];
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isCardList = (value: unknown): value is string[] => Array.isArray(value) && value.every(card => CARDS.includes(card));
const isSeats = (value: unknown): value is SeatKind[] => Array.isArray(value) && value[0] === "human"
    && value.every(seat => seat === "human" || seat === "computer");

const isGame = (game: unknown): game is PouilleuxGame => {
    if (!isObject(game) || !Array.isArray(game.hands) || !game.hands.every(isCardList)) return false;
    const seatCount = game.hands.length;
    const isSeat = (value: unknown) => isCount(value) && value < seatCount;
    if (seatCount < 2 || seatCount > POUILLEUX_MAX_SEATS || !Array.isArray(game.pairs) || game.pairs.length !== seatCount || !game.pairs.every(isCardList)) return false;
    const all = [...game.hands.flat(), ...game.pairs.flat()];
    const last = game.lastDraw;
    return all.length === GAME_CARD_COUNT && new Set(all).size === GAME_CARD_COUNT
        && isSeat(game.turn) && typeof game.hasDrawn === "boolean" && (game.loser === null || isSeat(game.loser))
        && (last === null || (isObject(last) && isSeat(last.from) && isSeat(last.by) && CARDS.includes(last.card)))
        && Number.isInteger(game.seed) && isCount(game.draws);
};

// a game of version 1, where the pairs were laid on their own and the players were one human against the computer
// or only humans: it goes on at the start of the turn of the player who was to draw
const migrated = (saved: Record<string, unknown>): Record<string, unknown> | null => {
    if (saved.version !== 1 || !isObject(saved.game) || typeof saved.isSolo !== "boolean" || !Array.isArray(saved.playerNames)) return null;
    const {isSolo, ...rest} = saved;
    const last = saved.game.lastDraw;
    return {
        ...rest,
        version: VERSION,
        seats: saved.playerNames.map((_, seat) => seat > 0 && isSolo ? "computer" : "human"),
        game: {...saved.game, hasDrawn: false, lastDraw: isObject(last) ? {from: last.from, by: last.by, card: last.card} : null},
    };
};

// a stored game that does not have this shape is ignored, as if there was none
export const decodeSavedPouilleuxGame = (text: string): SavedPouilleuxGame | null => {
    try {
        const parsed: unknown = JSON.parse(text);
        const saved = isObject(parsed) && parsed.version === 1 ? migrated(parsed) : parsed;
        if (!isObject(saved) || saved.version !== VERSION || !isGame(saved.game)) return null;
        if (!isSeats(saved.seats) || saved.seats.length !== saved.game.hands.length || !isCount(saved.moveCount)) return null;
        if (!Array.isArray(saved.playerNames) || saved.playerNames.length !== saved.seats.length
            || !saved.playerNames.every(name => name === null || typeof name === "string")) return null;
        const {game, seats, playerNames, moveCount} = saved as SavedPouilleuxGame;
        return {game, seats, playerNames, moveCount};
    } catch {
        return null;
    }
};

export const encodeSavedPouilleuxGame = (game: SavedPouilleuxGame): string => JSON.stringify({version: VERSION, ...game});

// one letter for each seat: h for a human, c for the computer
const PREFIX = "cardgames.pouilleux.game.";
const storageKey = ({seats}: PouilleuxVariant) => PREFIX + seats.map(seat => seat === "human" ? "h" : "c").join("");
const variantOfKey = (key: string): PouilleuxVariant | null => {
    const match = /^cardgames\.pouilleux\.game\.(h[hc]{1,5})$/.exec(key);
    return match ? {seats: match[1].split("").map(letter => letter === "h" ? "human" : "computer")} : null;
};
// version 1 kept a game under "solo" (one human against the computer) or the number of humans
const legacyKey = (key: string): string | null => {
    const match = /^cardgames\.pouilleux\.game\.(solo|\d)$/.exec(key);
    if (!match) return null;
    return PREFIX + (match[1] === "solo" ? "hc" : "h".repeat(Number(match[1])));
};

// Stores the games in the browser; without storage (private mode, blocked...) the games are simply not kept
export class LocalStoragePouilleuxSaveAdapter implements PouilleuxSaveService {
    private readonly store: LocalStorageVariantStore<PouilleuxVariant, SavedPouilleuxGame>;

    constructor() {
        LocalStoragePouilleuxSaveAdapter.moveLegacyGames();
        this.store = new LocalStorageVariantStore<PouilleuxVariant, SavedPouilleuxGame>({
            name: "Pouilleux",
            storageKey,
            variantOfKey,
            encode: encodeSavedPouilleuxGame,
            decode: decodeSavedPouilleuxGame,
        });
    }

    // the games of version 1 go under the key of their seats, read again at load
    private static moveLegacyGames() {
        try {
            const keys = Array.from({length: localStorage.length}, (_, index) => localStorage.key(index));
            keys.forEach(key => {
                const moved = key === null ? null : legacyKey(key);
                if (key === null || moved === null) return;
                const text = localStorage.getItem(key);
                localStorage.removeItem(key);
                if (text !== null && localStorage.getItem(moved) === null) localStorage.setItem(moved, text);
            });
        } catch {
            // without storage, there is nothing to move
        }
    }

    load = (variant: PouilleuxVariant) => this.store.load(variant);
    savedVariants = () => this.store.savedVariants();
    save = (variant: PouilleuxVariant, game: SavedPouilleuxGame) => this.store.save(variant, game);
    clear = (variant: PouilleuxVariant) => this.store.clear(variant);
}
