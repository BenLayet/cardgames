import type {EightsSaveService, EightsVariant, SavedEightsGame} from "../domain/eights-save.service.ts";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";

export const fakeEightsSaveService = () =>
    fakeVariantSaveService<EightsVariant, SavedEightsGame>(({players}) => String(players)) satisfies EightsSaveService;
