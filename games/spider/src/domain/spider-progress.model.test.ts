import {describe, expect, it} from "vitest";

import {currentStreak, dailySeed, dayOf, NO_PROGRESS, progressAfterWin, streakAfterWin, type WonGame} from "./spider-progress.model.ts";
import {SOLVABLE_DEAL_SEEDS} from "./spider-deals.ts";

const at = (day: string, hour = 12) => new Date(`${day}T${String(hour).padStart(2, "0")}:00:00`).getTime();
const game = (overrides: Partial<WonGame> = {}): WonGame => ({
    cardCount: 104, suitCount: 1, moveCount: 300, elapsedMs: 20 * 60 * 1000, wonAt: at("2026-11-29"), usedUndo: true, usedHint: true, ...overrides,
});

describe("days won in a row", () => {
    it("tells the day of a time on the device", () => {
        expect(dayOf(at("2026-11-29", 0))).toBe("2026-11-29");
        expect(dayOf(at("2026-11-29", 23))).toBe("2026-11-29");
    });

    it("grows with each next day won, and starts again after a day without a win", () => {
        const first = streakAfterWin({current: 0, best: 0, lastDay: null}, "2026-11-29");
        expect(first).toEqual({current: 1, best: 1, lastDay: "2026-11-29"});
        expect(streakAfterWin(first, "2026-11-29")).toEqual(first);
        const second = streakAfterWin(first, "2026-11-30");
        expect(second).toEqual({current: 2, best: 2, lastDay: "2026-11-30"});
        // over the end of a month
        expect(streakAfterWin(second, "2026-12-01").current).toBe(3);
        expect(streakAfterWin(second, "2026-12-02")).toEqual({current: 1, best: 2, lastDay: "2026-12-02"});
    });

    it("is broken once a whole day has passed without a win", () => {
        const streak = {current: 4, best: 4, lastDay: "2026-11-29"};
        expect(currentStreak(streak, "2026-11-29")).toBe(4);
        expect(currentStreak(streak, "2026-11-30")).toBe(4);
        expect(currentStreak(streak, "2026-12-01")).toBe(0);
    });
});

describe("achievements", () => {
    it("unlocks the first win, and nothing else for a helped, long, slow game", () => {
        const {progress, unlocked} = progressAfterWin(NO_PROGRESS, game());
        expect(unlocked).toEqual(["firstWin"]);
        expect(progress.achievements).toEqual({firstWin: game().wonAt});
        expect(progress.winCount).toBe(1);
    });

    it("unlocks what a game without help, short and fast earns", () => {
        const {unlocked} = progressAfterWin(NO_PROGRESS, game({usedUndo: false, usedHint: false, moveCount: 150, elapsedMs: 4 * 60 * 1000, suitCount: 4}));
        expect(unlocked).toEqual(["firstWin", "noUndo", "noHint", "pure", "fewMoves", "fast", "twoSuits", "fourSuits", "fullFourSuits"]);
    });

    it("unlocks an achievement once, with the time of the first game that earned it", () => {
        const first = progressAfterWin(NO_PROGRESS, game({usedHint: false}));
        const second = progressAfterWin(first.progress, game({usedHint: false, wonAt: at("2026-11-30")}));
        expect(second.unlocked).toEqual([]);
        expect(second.progress.achievements.noHint).toBe(game().wonAt);
    });

    it("unlocks the daily challenge, ten wins and three days in a row", () => {
        let progress = NO_PROGRESS;
        const unlocked: string[] = [];
        ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-22", "2026-11-22", "2026-11-22", "2026-11-22", "2026-11-22", "2026-11-22"]
            .forEach(day => {
                progress = progressAfterWin(progress, game({wonAt: at(day)})).progress;
            });
        const tenth = progressAfterWin(progress, game({wonAt: at("2026-11-22"), daily: "2026-11-22"}));
        unlocked.push(...tenth.unlocked);
        expect(unlocked).toEqual(["tenWins", "daily"]);
        expect(tenth.progress.achievements.streak3).toBeDefined();
    });
});

describe("daily challenge", () => {
    it("deals the same solvable deal all day, another one the next day", () => {
        const variant = {cardCount: 104, suitCount: 4};
        expect(dailySeed(variant, "2026-11-29")).toBe(dailySeed(variant, "2026-11-29"));
        expect(SOLVABLE_DEAL_SEEDS[104]?.[4]).toContain(dailySeed(variant, "2026-11-29"));
        const days = Array.from({length: 30}, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
        expect(new Set(days.map(day => dailySeed(variant, day))).size).toBeGreaterThan(25);
    });
});
