import type {MemorySaveService, MemoryVariant, SavedMemoryGame} from "../domain/memory-save.service.ts";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";

export const fakeMemorySaveService = () =>
    fakeVariantSaveService<MemoryVariant, SavedMemoryGame>(({players, cardCount}) => `${players}.${cardCount}`) satisfies MemorySaveService;
