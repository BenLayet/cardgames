import {vi} from "vitest";
import {fakeVariantSaveService} from "@cardgames/table-kit/test/fakes.ts";
import type {SpiderSaveService} from "../domain/spider-save.service.ts";
import type {SavedSpiderGame, SpiderVariant} from "../domain/spider.model.ts";
import type {SpiderRecordsService} from "../domain/spider-records.service.ts";
import type {SpiderWin} from "../domain/spider-records.model.ts";
import {NO_PROGRESS, type SpiderProgress} from "../domain/spider-progress.model.ts";
import type {SpiderProgressService} from "../domain/spider-progress.service.ts";
import type {SpiderSolutionService} from "../domain/spider-solution.service.ts";
import {findSolution} from "../domain/spider-solver.ts";
import {dealSeededTable} from "../domain/spider.model.ts";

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

// Finds the solution of a deal in the test itself, and answers it once the test calls answer();
// a deal of 26 cards is solved in a few hundredths of a second
export const fakeSpiderSolutionService = () => {
    let pending: (() => void)[] = [];
    return {
        solve: vi.fn((variant: SpiderVariant, seed: number) => new Promise<ReturnType<typeof findSolution>>(resolve => {
            pending.push(() => resolve(findSolution(dealSeededTable(variant, seed))));
        })),
        // answers the searches asked so far, and waits for their answers to be taken
        answer: async () => {
            const asked = pending;
            pending = [];
            asked.forEach(answer => answer());
            await Promise.resolve();
        },
    } satisfies SpiderSolutionService & { answer: () => Promise<void> };
};
