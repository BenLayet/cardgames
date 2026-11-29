import {type SavedSpiderGame, SPIDER_VARIANTS, type SpiderVariant, variantOf} from "../domain/spider.model.ts";
import type {SpiderSaveService} from "../domain/spider-save.service.ts";
import {LocalStorageVariantStore} from "@cardgames/table-kit/adapters/local-storage-variant-store.ts";
import {decodeSavedGame, encodeSavedGame} from "./spider-save.codec.ts";

// one game for each number of cards and of suits, and one daily challenge
const storageKey = ({cardCount, suitCount, daily}: SpiderVariant) => daily === undefined
    ? `cardgames.spider.game.${cardCount}.${suitCount}`
    : `cardgames.spider.daily.${daily}.${cardCount}.${suitCount}`;
const DAILY_KEY = /^cardgames\.spider\.daily\.(\d{4}-\d{2}-\d{2})\.(\d+)\.(\d+)$/;
const variantOfKey = (key: string): SpiderVariant | null => {
    const daily = DAILY_KEY.exec(key);
    if (daily !== null) {
        const variant = SPIDER_VARIANTS.find(v => v.cardCount === Number(daily[2]) && v.suitCount === Number(daily[3]));
        return variant ? {...variant, daily: daily[1]} : null;
    }
    return SPIDER_VARIANTS.find(variant => storageKey(variant) === key) ?? null;
};

// the newer half of an undo history
const newerHalf = <T>(history: T[]) => history.slice(Math.ceil(history.length / 2));

// When the storage is full, the oldest moves are dropped from the undo, of the game and of its saved positions,
// until the game fits; once there is nothing left to undo, the oldest saved positions go
export const shrinkGame = (game: SavedSpiderGame): SavedSpiderGame | null => {
    const hasHistory = game.history.length > 0 || game.positions.some(position => position.history.length > 0);
    if (hasHistory) return {
        ...game,
        history: newerHalf(game.history),
        positions: game.positions.map(position => ({...position, history: newerHalf(position.history)})),
    };
    return game.positions.length === 0 ? null : {...game, positions: game.positions.slice(1)};
};

// Stores the games in the browser; without storage (private mode, blocked...) the games are simply not kept
export class LocalStorageSpiderSaveAdapter implements SpiderSaveService {
    private readonly store = new LocalStorageVariantStore<SpiderVariant, SavedSpiderGame>({
        name: "spider",
        storageKey,
        variantOfKey,
        encode: encodeSavedGame,
        decode: decodeSavedGame,
        // where the single game was kept before
        legacy: {key: "cardgames.spider.game", variantOf: game => variantOf(game.table)},
        shrink: shrinkGame,
    });

    load = (variant: SpiderVariant) => this.store.load(variant);
    savedVariants = () => this.store.savedVariants();
    save = (variant: SpiderVariant, game: SavedSpiderGame) => {
        // the daily challenge of an earlier day can no longer be played
        if (variant.daily !== undefined) this.store.savedVariants()
            .filter(saved => saved.daily !== undefined && saved.daily !== variant.daily
                && saved.cardCount === variant.cardCount && saved.suitCount === variant.suitCount)
            .forEach(saved => this.store.clear(saved));
        this.store.save(variant, game);
    };
    clear = (variant: SpiderVariant) => this.store.clear(variant);
}
