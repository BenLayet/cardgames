import type {SpiderWin} from "../../../model/spider-records.model.ts";
import type {SpiderVariant} from "../../../model/spider.model.ts";
import type {Achievement, Day, SpiderProgress} from "../../../model/spider-progress.model.ts";

export const createInitialState = (savedVariants: SpiderVariant[], wins: SpiderWin[], progress: SpiderProgress, today: Day) => ({
    isStarted: false,
    // the numbers of suits and of cards that have a game in progress to resume, and the daily challenges in progress
    savedVariants,
    // the best won games of each kind
    wins,
    // the days won in a row, the achievements, the games won
    progress,
    // the achievements unlocked by the last game won
    unlocked: [] as Achievement[],
    // the day of the daily challenge, as when the application started or the last challenge was asked
    today,
});

export type State = ReturnType<typeof createInitialState>;
