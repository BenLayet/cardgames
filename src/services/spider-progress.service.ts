import type {SpiderProgress} from "../model/spider-progress.model.ts";

// Keeps what a Spider player has done over time: the days won in a row, the achievements, the games won
export interface SpiderProgressService {
    // nothing done yet when nothing was kept, or the storage cannot be read
    load(): SpiderProgress;
    save(progress: SpiderProgress): void;
}
