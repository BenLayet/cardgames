import type {__Name__SaveService, __Name__Variant, Saved__Name__Game} from "../domain/__folder__-save.service.ts";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";

export const fake__Name__SaveService = () =>
    fakeVariantSaveService<__Name__Variant, Saved__Name__Game>(({players}) => String(players)) satisfies __Name__SaveService;
