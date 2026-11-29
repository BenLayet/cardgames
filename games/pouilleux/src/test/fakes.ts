import type {PouilleuxSaveService, PouilleuxVariant, SavedPouilleuxGame} from "../domain/pouilleux-save.service.ts";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";

export const fakePouilleuxSaveService = () =>
    fakeVariantSaveService<PouilleuxVariant, SavedPouilleuxGame>(({seats}) => seats.join()) satisfies PouilleuxSaveService;
