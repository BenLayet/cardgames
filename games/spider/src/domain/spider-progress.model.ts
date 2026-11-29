import type {SpiderWin} from "./spider-records.model.ts";
import {SOLVABLE_DEAL_SEEDS} from "./spider-deals.ts";
import type {SpiderVariant} from "./spider.model.ts";

// What a Spider player has done over time, beyond the best games: the days won in a row, the achievements,
// the number of games won. The functions below never change what they are given.

// a day of the player's calendar, as "2026-11-29"
export type Day = string;
const two = (n: number) => String(n).padStart(2, "0");
// the day of a time, in the time zone of the device
export const dayOf = (ms: number): Day => {
    const date = new Date(ms);
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
};
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const isDay = (value: unknown): value is Day => typeof value === "string" && DAY_PATTERN.test(value);
// the number of days from one day to another
const daysBetween = (from: Day, to: Day): number => {
    const utc = (day: Day) => {
        const [, year, month, date] = DAY_PATTERN.exec(day) ?? [];
        return Date.UTC(Number(year), Number(month) - 1, Number(date));
    };
    return Math.round((utc(to) - utc(from)) / (24 * 60 * 60 * 1000));
};

// The days in a row with at least one game won
export type Streak = { current: number, best: number, lastDay: Day | null };
export const NO_STREAK: Streak = {current: 0, best: 0, lastDay: null};
export const streakAfterWin = (streak: Streak, day: Day): Streak => {
    if (streak.lastDay === day) return streak;
    const current = streak.lastDay !== null && daysBetween(streak.lastDay, day) === 1 ? streak.current + 1 : 1;
    return {current, best: Math.max(streak.best, current), lastDay: day};
};
// the streak goes on today if a game was won yesterday or today; otherwise it is broken
export const currentStreak = (streak: Streak, today: Day): number =>
    streak.lastDay !== null && daysBetween(streak.lastDay, today) <= 1 ? streak.current : 0;

// The achievements, in the order they are listed
export const ACHIEVEMENTS = [
    "firstWin", "tenWins", "noUndo", "noHint", "pure", "fewMoves", "fast", "twoSuits", "fourSuits", "fullFourSuits",
    "daily", "streak3", "streak7",
] as const;
export type Achievement = (typeof ACHIEVEMENTS)[number];
// a win in fewer moves than this, for each number of cards
export const FEW_MOVES: Readonly<Record<number, number>> = {26: 40, 52: 100, 104: 200};
// a win in less time than this
export const FAST_MS = 5 * 60 * 1000;

// How a game was won, beyond what the records keep
export type WonGame = SpiderWin & {
    // an undo or a saved position taken back
    usedUndo: boolean;
    usedHint: boolean;
};

export type SpiderProgress = {
    winCount: number;
    streak: Streak;
    // when each achievement was unlocked
    achievements: Partial<Record<Achievement, number>>;
};
export const NO_PROGRESS: SpiderProgress = {winCount: 0, streak: NO_STREAK, achievements: {}};

// the achievements that a won game earns, the player having won so many games and days in a row with it
const earned = (game: WonGame, winCount: number, streak: number): Achievement[] => {
    const checks: Record<Achievement, boolean> = {
        firstWin: winCount >= 1,
        tenWins: winCount >= 10,
        noUndo: !game.usedUndo,
        noHint: !game.usedHint,
        pure: !game.usedUndo && !game.usedHint,
        fewMoves: game.moveCount < (FEW_MOVES[game.cardCount] ?? 0),
        fast: game.elapsedMs !== null && game.elapsedMs < FAST_MS,
        twoSuits: game.suitCount >= 2,
        fourSuits: game.suitCount >= 4,
        fullFourSuits: game.suitCount >= 4 && game.cardCount >= 104,
        daily: game.daily !== undefined,
        streak3: streak >= 3,
        streak7: streak >= 7,
    };
    return ACHIEVEMENTS.filter(achievement => checks[achievement]);
};

// what is new after a game is won: the progress, and the achievements unlocked by this game
export const progressAfterWin = (progress: SpiderProgress, game: WonGame): { progress: SpiderProgress, unlocked: Achievement[] } => {
    const winCount = progress.winCount + 1;
    const streak = streakAfterWin(progress.streak, dayOf(game.wonAt));
    const unlocked = earned(game, winCount, streak.current).filter(achievement => progress.achievements[achievement] === undefined);
    const achievements = {...progress.achievements};
    unlocked.forEach(achievement => {
        achievements[achievement] = game.wonAt;
    });
    return {progress: {winCount, streak, achievements}, unlocked};
};

export const isSpiderProgress = (value: unknown): value is SpiderProgress => {
    const progress = value as Partial<SpiderProgress> | null;
    const streak = progress?.streak as Partial<Streak> | null | undefined;
    return typeof progress === "object" && progress !== null
        && Number.isInteger(progress.winCount)
        && typeof streak === "object" && streak !== null
        && Number.isInteger(streak.current) && Number.isInteger(streak.best)
        && (streak.lastDay === null || isDay(streak.lastDay))
        && typeof progress.achievements === "object" && (progress.achievements as unknown) !== null
        && Object.entries(progress.achievements).every(([key, at]) =>
            (ACHIEVEMENTS as readonly string[]).includes(key) && typeof at === "number");
};

// The daily challenge: the same deal for everybody on a day, for each number of cards and of suits,
// picked from the deals the solver won by the day alone
const hash = (text: string): number => {
    // FNV-1a
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
};
export const dailySeed = ({suitCount, cardCount}: SpiderVariant, day: Day): number => {
    const seeds = SOLVABLE_DEAL_SEEDS[cardCount]?.[suitCount] ?? [];
    if (seeds.length === 0) throw new Error(`No solvable deal is known with ${cardCount} cards and ${suitCount} suits`);
    return seeds[hash(`${day}/${cardCount}/${suitCount}`) % seeds.length];
};
