import type {ExtractComponentValuesContract, Selector, Selectors} from "@softer-components/types";

import type {State} from "./spider.component.state";
import type {Children} from "./spider.component.contract.ts";
import {bestDailyWin, bestRankOf, type SpiderWin, topWins} from "../../../model/spider-records.model.ts";
import {currentStreak, dayOf} from "../../../model/spider-progress.model.ts";
import {sameVariant, type SpiderVariant} from "../../../model/spider.model.ts";

const isStarted = (state: State) => state.isStarted;
const isStartable = (state: State) => !state.isStarted;
const variant = ((_, childrenValues): SpiderVariant => ({
    suitCount: childrenValues.setup.values.suitCount(),
    cardCount: childrenValues.setup.values.cardCount(),
})) satisfies Selector<State, Children>;
// the game being played: the daily challenge has its own save
const playedVariant = ((_, childrenValues): SpiderVariant => childrenValues.game.values.variant()) satisfies Selector<State, Children>;
// the daily challenge of today, with the chosen numbers of suits and cards
const dailyVariant = ((state: State, childrenValues): SpiderVariant => ({...variant(state, childrenValues), daily: state.today})) satisfies Selector<State, Children>;
const canResumeDaily = ((state: State, childrenValues) => !state.isStarted
    && state.savedVariants.some(saved => sameVariant(saved, dailyVariant(state, childrenValues)))) satisfies Selector<State, Children>;
// only the game of the chosen numbers of suits and cards can be resumed
const canResume = ((state: State, childrenValues) => !state.isStarted
    && state.savedVariants.some(saved => sameVariant(saved, variant(state, childrenValues)))) satisfies Selector<State, Children>;
// the won game, with its place among the best ones of its kind by moves and by time, over the most important period
// where it has one, and the best games of all time
const victory = ((state: State, childrenValues) => {
    const win: SpiderWin | null = childrenValues.game.values.win();
    if (win === null) return null;
    return {
        win,
        moveRank: bestRankOf(state.wins, win, "moves"),
        timeRank: bestRankOf(state.wins, win, "time"),
        bestMoves: topWins(state.wins, win, {measure: "moves"})[0] ?? null,
        bestTime: topWins(state.wins, win, {measure: "time"})[0] ?? null,
        // the best game of the daily challenge, this one included
        dailyBest: bestDailyWin(state.wins, win),
        streak: currentStreak(state.progress.streak, dayOf(win.wonAt)),
        bestStreak: state.progress.streak.best,
        unlocked: state.unlocked,
    };
}) satisfies Selector<State, Children>;
// the time played shows during the game, as chosen in the menu
const showClock = ((_, childrenValues) => childrenValues.setup.values.choices().clock !== 0) satisfies Selector<State, Children>;
export const selectors = {
    showClock,
    isStarted,
    isStartable,
    canResume,
    variant,
    playedVariant,
    savedVariants: (state: State) => state.savedVariants,
    canResumeDaily,
    wins: (state: State) => state.wins,
    progress: (state: State) => state.progress,
    achievements: (state: State) => state.progress.achievements,
    victory,
} satisfies Selectors<State, Children>;
export type Values = ExtractComponentValuesContract<typeof selectors>;
