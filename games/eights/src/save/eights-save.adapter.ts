import {DECK, SUITS} from "@cardgames/game-api/deck.model.ts";
import {LocalStorageVariantStore} from "@cardgames/table-kit/adapters/local-storage-variant-store.ts";
import {EIGHTS_MAX_SEATS, type EightsGame} from "../domain/eights.model.ts";
import type {EightsSaveService, EightsVariant, SavedEightsGame} from "../domain/eights-save.service.ts";

const VERSION = 1;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const CARDS: unknown[] = [...DECK];
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isCardList = (value: unknown): value is string[] => Array.isArray(value) && value.every(card => CARDS.includes(card));

const isGame = (game: unknown): game is EightsGame => {
    if (!isObject(game) || !Array.isArray(game.hands) || !game.hands.every(isCardList)) return false;
    const seatCount = game.hands.length;
    const isSeat = (value: unknown) => isCount(value) && value < seatCount;
    if (seatCount < 2 || seatCount > EIGHTS_MAX_SEATS || !isCardList(game.stock) || !isCardList(game.discard) || game.discard.length === 0) return false;
    // every card of the deck once
    const all = [...game.hands.flat(), ...game.stock, ...game.discard];
    return all.length === DECK.length && new Set(all).size === DECK.length
        && (SUITS as readonly unknown[]).includes(game.suit) && isSeat(game.turn)
        && (game.drawn === null || (typeof game.drawn === "string" && (game.hands[game.turn as number] as unknown[]).includes(game.drawn)))
        && (game.winner === null || isSeat(game.winner))
        && Number.isInteger(game.seed) && isCount(game.reshuffles);
};

// a stored game that does not have this shape is ignored, as if there was none
export const decodeSavedEightsGame = (text: string): SavedEightsGame | null => {
    try {
        const saved: unknown = JSON.parse(text);
        if (!isObject(saved) || saved.version !== VERSION || !isGame(saved.game)) return null;
        if (typeof saved.isSolo !== "boolean" || !isCount(saved.moveCount)) return null;
        if (!Array.isArray(saved.playerNames) || !saved.playerNames.every(name => name === null || typeof name === "string")) return null;
        const {game, isSolo, playerNames, moveCount} = saved as SavedEightsGame;
        return {game, isSolo, playerNames, moveCount};
    } catch {
        return null;
    }
};

export const encodeSavedEightsGame = (game: SavedEightsGame): string => JSON.stringify({version: VERSION, ...game});

const storageKey = ({players}: EightsVariant) => `cardgames.eights.game.${players}`;
const variantOfKey = (key: string): EightsVariant | null => {
    const match = /^cardgames\.eights\.game\.(solo|\d)$/.exec(key);
    return match ? {players: match[1] === "solo" ? "solo" : Number(match[1])} : null;
};

// Stores the games in the browser; without storage (private mode, blocked...) the games are simply not kept
export class LocalStorageEightsSaveAdapter implements EightsSaveService {
    private readonly store = new LocalStorageVariantStore<EightsVariant, SavedEightsGame>({
        name: "Huit américain",
        storageKey,
        variantOfKey,
        encode: encodeSavedEightsGame,
        decode: decodeSavedEightsGame,
    });

    load = (variant: EightsVariant) => this.store.load(variant);
    savedVariants = () => this.store.savedVariants();
    save = (variant: EightsVariant, game: SavedEightsGame) => this.store.save(variant, game);
    clear = (variant: EightsVariant) => this.store.clear(variant);
}
