import {DECK} from "@cardgames/game-api/deck.model.ts";
import {LocalStorageVariantStore} from "@cardgames/table-kit/adapters/local-storage-variant-store.ts";
import type {__Name__Game} from "../domain/__folder__.model.ts";
import type {__Name__SaveService, __Name__Variant, Saved__Name__Game} from "../domain/__folder__-save.service.ts";

// the shape of the saved games: raise it when the shape changes, and migrate or ignore the older ones (CLAUDE.md §2)
const VERSION = 1;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const CARDS: unknown[] = [...DECK];
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isCards = (value: unknown): value is unknown[] => Array.isArray(value) && value.every(card => CARDS.includes(card));

const isGame = (game: unknown): game is __Name__Game =>
    isObject(game) && isCards(game.stock) && Array.isArray(game.piles) && game.piles.length > 0 && game.piles.every(isCards)
    && isCount(game.turn) && game.turn < game.piles.length && isCount(game.round);

// a stored game that does not have this shape is ignored, as if there was none
export const decodeSaved__Name__Game = (text: string): Saved__Name__Game | null => {
    try {
        const saved: unknown = JSON.parse(text);
        if (!isObject(saved) || saved.version !== VERSION || !isGame(saved.game)) return null;
        if (!Number.isInteger(saved.seed) || !isCount(saved.moveCount)) return null;
        if (!Array.isArray(saved.playerNames) || !saved.playerNames.every(name => name === null || typeof name === "string")) return null;
        const {game, seed, playerNames, moveCount} = saved as Saved__Name__Game;
        return {game, seed, playerNames, moveCount};
    } catch {
        return null;
    }
};

export const encodeSaved__Name__Game = (game: Saved__Name__Game): string => JSON.stringify({version: VERSION, ...game});

const storageKey = ({players}: __Name__Variant) => `cardgames.__id__.game.${players}`;
const variantOfKey = (key: string): __Name__Variant | null => {
    const match = /^cardgames\.__id__\.game\.(\d+)$/.exec(key);
    return match ? {players: Number(match[1])} : null;
};

// Stores the games in the browser; without storage (private mode, blocked...) the games are simply not kept
export class LocalStorage__Name__SaveAdapter implements __Name__SaveService {
    private readonly store = new LocalStorageVariantStore<__Name__Variant, Saved__Name__Game>({
        name: "__English__",
        storageKey,
        variantOfKey,
        encode: encodeSaved__Name__Game,
        decode: decodeSaved__Name__Game,
    });

    load = (variant: __Name__Variant) => this.store.load(variant);
    savedVariants = () => this.store.savedVariants();
    save = (variant: __Name__Variant, game: Saved__Name__Game) => this.store.save(variant, game);
    clear = (variant: __Name__Variant) => this.store.clear(variant);
}
