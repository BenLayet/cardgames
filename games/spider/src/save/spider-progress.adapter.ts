import {isSpiderProgress, NO_PROGRESS, type SpiderProgress} from "../domain/spider-progress.model.ts";
import type {SpiderProgressService} from "../domain/spider-progress.service.ts";
import {isStoredObject, migrate, type Migration} from "@cardgames/table-kit/adapters/migrations.ts";

const STORAGE_KEY = "cardgames.spider.progress";

// Each change of the stored progress adds a migration at the end; the format field gives the version
const MIGRATIONS: readonly (Migration | undefined)[] = [
    // there was no version 0
    undefined,
];

export const encodeProgress = (progress: SpiderProgress): string => JSON.stringify({format: MIGRATIONS.length, ...progress});

// what was done, or nothing for a text of an unknown shape
export const decodeProgress = (text: string): SpiderProgress => {
    try {
        const parsed: unknown = JSON.parse(text);
        if (!isStoredObject(parsed)) return NO_PROGRESS;
        const stored = migrate(parsed, Number(parsed.format), MIGRATIONS);
        if (stored === null) return NO_PROGRESS;
        const progress = {winCount: stored.winCount, streak: stored.streak, achievements: stored.achievements};
        return isSpiderProgress(progress) ? progress : NO_PROGRESS;
    } catch {
        return NO_PROGRESS;
    }
};

// Stores the progress in the browser; without storage (private mode, blocked, full...) it is simply not kept
export class LocalStorageSpiderProgressAdapter implements SpiderProgressService {
    load = (): SpiderProgress => {
        try {
            const text = localStorage.getItem(STORAGE_KEY);
            return text === null ? NO_PROGRESS : decodeProgress(text);
        } catch {
            return NO_PROGRESS;
        }
    };

    save = (progress: SpiderProgress): void => {
        try {
            localStorage.setItem(STORAGE_KEY, encodeProgress(progress));
        } catch {
            // not kept
        }
    };
}
