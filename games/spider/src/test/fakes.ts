import {vi} from "vitest";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";
import type {SpiderSaveService} from "../domain/spider-save.service.ts";
import type {SavedSpiderGame, SpiderVariant} from "../domain/spider.model.ts";
import type {SpiderRecordsService} from "../domain/spider-records.service.ts";
import type {SpiderWin} from "../domain/spider-records.model.ts";
import {NO_PROGRESS, type SpiderProgress} from "../domain/spider-progress.model.ts";
import type {SpiderProgressService} from "../domain/spider-progress.service.ts";

export const fakeSpiderSaveService = () =>
    fakeVariantSaveService<SpiderVariant, SavedSpiderGame>(({cardCount, suitCount, daily}) => `${cardCount}.${suitCount}.${daily ?? ""}`, false) satisfies SpiderSaveService;

// Keeps the won Spider games in memory
export const fakeSpiderRecordsService = (initial: SpiderWin[] = []) => {
    let wins = initial;
    return {
        load: () => wins,
        save: vi.fn((kept: SpiderWin[]) => {
            wins = structuredClone(kept);
        }),
    } satisfies SpiderRecordsService;
};

// Keeps the Spider progress in memory
export const fakeSpiderProgressService = (initial: SpiderProgress = NO_PROGRESS) => {
    let progress = initial;
    return {
        load: () => progress,
        save: vi.fn((kept: SpiderProgress) => {
            progress = structuredClone(kept);
        }),
    } satisfies SpiderProgressService;
};
