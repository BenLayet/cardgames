import type {BattleSaveService, BattleVariant, SavedBattleGame} from "../domain/battle-save.service.ts";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";

export const fakeBattleSaveService = () =>
    fakeVariantSaveService<BattleVariant, SavedBattleGame>(({players, cardCount}) => `${players}.${cardCount}`) satisfies BattleSaveService;
