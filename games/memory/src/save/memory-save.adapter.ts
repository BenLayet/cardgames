import {DECK} from "@cardgames/game-api/deck.model.ts";
import {LocalStorageVariantStore} from "@cardgames/table-kit/adapters/local-storage-variant-store.ts";
import type {MemoryGame} from "../domain/memory.model.ts";
import type {MemorySaveService, MemoryVariant, SavedMemoryGame} from "../domain/memory-save.service.ts";

const VERSION = 1;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const CARDS: unknown[] = [...DECK];
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isListOf = (value: unknown, isItem: (item: unknown) => boolean): value is unknown[] => Array.isArray(value) && value.every(isItem);

const isGame = (game: unknown): game is MemoryGame => {
    if (!isObject(game) || !isListOf(game.cards, card => CARDS.includes(card)) || !isListOf(game.pairs, isCount)) return false;
    const placeCount = game.cards.length;
    const seatCount = game.pairs.length;
    const isSeat = (value: unknown) => isCount(value) && value < seatCount;
    const isPlace = (value: unknown) => isCount(value) && value < placeCount;
    return placeCount > 0 && seatCount > 0 && new Set(game.cards).size === placeCount
        && isListOf(game.owners, owner => owner === null || isSeat(owner)) && game.owners.length === placeCount
        && isListOf(game.flipped, isPlace) && game.flipped.length <= 2
        && isListOf(game.seen, seen => typeof seen === "boolean") && game.seen.length === placeCount
        && isSeat(game.turn)
        && isListOf(game.attempts, isCount) && game.attempts.length === seatCount;
};

// a stored game that does not have this shape is ignored, as if there was none
export const decodeSavedMemoryGame = (text: string): SavedMemoryGame | null => {
    try {
        const saved: unknown = JSON.parse(text);
        if (!isObject(saved) || saved.version !== VERSION || !isGame(saved.game)) return null;
        if (!Number.isInteger(saved.seed) || typeof saved.isSolo !== "boolean" || !isCount(saved.moveCount)) return null;
        if (!isListOf(saved.playerNames, name => name === null || typeof name === "string")) return null;
        const {game, seed, isSolo, playerNames, moveCount} = saved as SavedMemoryGame;
        return {game, seed, isSolo, playerNames, moveCount};
    } catch {
        return null;
    }
};

export const encodeSavedMemoryGame = (game: SavedMemoryGame): string => JSON.stringify({version: VERSION, ...game});

const storageKey = ({players, cardCount}: MemoryVariant) => `cardgames.memory.game.${players}.${cardCount}`;
const variantOfKey = (key: string): MemoryVariant | null => {
    const match = /^cardgames\.memory\.game\.(solo|\d)\.(\d+)$/.exec(key);
    return match ? {players: match[1] === "solo" ? "solo" : Number(match[1]), cardCount: Number(match[2])} : null;
};

// Stores the games in the browser; without storage (private mode, blocked...) the games are simply not kept
export class LocalStorageMemorySaveAdapter implements MemorySaveService {
    private readonly store = new LocalStorageVariantStore<MemoryVariant, SavedMemoryGame>({
        name: "Memory",
        storageKey,
        variantOfKey,
        encode: encodeSavedMemoryGame,
        decode: decodeSavedMemoryGame,
    });

    load = (variant: MemoryVariant) => this.store.load(variant);
    savedVariants = () => this.store.savedVariants();
    save = (variant: MemoryVariant, game: SavedMemoryGame) => this.store.save(variant, game);
    clear = (variant: MemoryVariant) => this.store.clear(variant);
}
