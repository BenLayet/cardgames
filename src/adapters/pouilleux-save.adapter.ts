import {DECK} from "../model/deck.model.ts";
import {LocalStorageVariantStore} from "./local-storage-variant-store.ts";
import {POUILLEUX_MAX_SEATS, type PouilleuxGame} from "../model/pouilleux.model.ts";
import type {PouilleuxSaveService, PouilleuxVariant, SavedPouilleuxGame} from "../services/pouilleux-save.service.ts";

const VERSION = 1;
// the deck of the game: the jack of clubs is taken out
const GAME_CARD_COUNT = 51;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const CARDS: unknown[] = [...DECK];
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isCardList = (value: unknown): value is string[] => Array.isArray(value) && value.every(card => CARDS.includes(card));

const isGame = (game: unknown): game is PouilleuxGame => {
    if (!isObject(game) || !Array.isArray(game.hands) || !game.hands.every(isCardList)) return false;
    const seatCount = game.hands.length;
    const isSeat = (value: unknown) => isCount(value) && value < seatCount;
    if (seatCount < 2 || seatCount > POUILLEUX_MAX_SEATS || !Array.isArray(game.pairs) || game.pairs.length !== seatCount || !game.pairs.every(isCardList)) return false;
    const all = [...game.hands.flat(), ...game.pairs.flat()];
    const last = game.lastDraw;
    return all.length === GAME_CARD_COUNT && new Set(all).size === GAME_CARD_COUNT
        && isSeat(game.turn) && (game.loser === null || isSeat(game.loser))
        && (last === null || (isObject(last) && isSeat(last.from) && isSeat(last.by) && CARDS.includes(last.card) && typeof last.paired === "boolean"))
        && Number.isInteger(game.seed) && isCount(game.draws);
};

// a stored game that does not have this shape is ignored, as if there was none
export const decodeSavedPouilleuxGame = (text: string): SavedPouilleuxGame | null => {
    try {
        const saved: unknown = JSON.parse(text);
        if (!isObject(saved) || saved.version !== VERSION || !isGame(saved.game)) return null;
        if (typeof saved.isSolo !== "boolean" || !isCount(saved.moveCount)) return null;
        if (!Array.isArray(saved.playerNames) || !saved.playerNames.every(name => name === null || typeof name === "string")) return null;
        const {game, isSolo, playerNames, moveCount} = saved as SavedPouilleuxGame;
        return {game, isSolo, playerNames, moveCount};
    } catch {
        return null;
    }
};

export const encodeSavedPouilleuxGame = (game: SavedPouilleuxGame): string => JSON.stringify({version: VERSION, ...game});

const storageKey = ({players}: PouilleuxVariant) => `cardgames.pouilleux.game.${players}`;
const variantOfKey = (key: string): PouilleuxVariant | null => {
    const match = /^cardgames\.pouilleux\.game\.(solo|\d)$/.exec(key);
    return match ? {players: match[1] === "solo" ? "solo" : Number(match[1])} : null;
};

// Stores the games in the browser; without storage (private mode, blocked...) the games are simply not kept
export class LocalStoragePouilleuxSaveAdapter implements PouilleuxSaveService {
    private readonly store = new LocalStorageVariantStore<PouilleuxVariant, SavedPouilleuxGame>({
        name: "Pouilleux",
        storageKey,
        variantOfKey,
        encode: encodeSavedPouilleuxGame,
        decode: decodeSavedPouilleuxGame,
    });

    load = (variant: PouilleuxVariant) => this.store.load(variant);
    savedVariants = () => this.store.savedVariants();
    save = (variant: PouilleuxVariant, game: SavedPouilleuxGame) => this.store.save(variant, game);
    clear = (variant: PouilleuxVariant) => this.store.clear(variant);
}
