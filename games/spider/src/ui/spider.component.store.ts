import {GameScreenStore, type ScreenDependencies} from "@cardgames/table-kit/game-screen.store.ts";
import type {SpiderSaveService} from "../domain/spider-save.service.ts";
import type {SpiderRecordsService} from "../domain/spider-records.service.ts";
import type {SpiderProgressService} from "../domain/spider-progress.service.ts";
import {sameVariant, type SpiderVariant} from "../domain/spider.model.ts";
import {bestDailyWin, bestRankOf, type SpiderWin, topWins, withWin} from "../domain/spider-records.model.ts";
import {type Achievement, currentStreak, type Day, dayOf, progressAfterWin, type SpiderProgress, type WonGame} from "../domain/spider-progress.model.ts";
import {type GameDependencies, SpiderGameStore, type SpiderGameListener} from "./game/game.component.store.ts";
import {spiderGame} from "../definition.ts";

export type SpiderDependencies = ScreenDependencies & GameDependencies & {
    spiderSaveService: SpiderSaveService,
    spiderRecordsService: SpiderRecordsService,
    spiderProgressService: SpiderProgressService,
};

type SpiderExtra = {
    // the best won games of each kind
    wins: SpiderWin[],
    // the days won in a row, the achievements, the games won
    progress: SpiderProgress,
    // the achievements unlocked by the last game won
    unlocked: Achievement[],
    // the day of the daily challenge, as when the application started or the last challenge was asked
    today: Day,
};

// The Spider screen: its setup, then its game, with the records, the achievements and the daily challenge.
// The numbers of suits and of cards that have a game in progress to resume, and the daily challenges in progress,
// are its saved variants.
export class SpiderStore extends GameScreenStore<SpiderVariant, SpiderVariant, SpiderExtra> {
    readonly game: SpiderGameStore;
    private readonly deps: SpiderDependencies;

    constructor(deps: SpiderDependencies) {
        super(spiderGame, deps, deps.spiderSaveService.savedVariants(), {
            wins: deps.spiderRecordsService.load(),
            progress: deps.spiderProgressService.load(),
            unlocked: [],
            today: dayOf(deps.clockService.now()),
        });
        this.deps = deps;
        this.game = new SpiderGameStore(deps, this.listener);
    }

    readonly listener: SpiderGameListener = {
        // the game played may be the daily challenge, saved apart from the other games
        gameSaved: () => this.gameSaved(this.game.getState().variant),
        // a won game is not kept
        gameEnded: () => this.forget(this.game.getState().variant),
        winRecorded: win => this.winRecorded(win),
    };

    // only the game of the chosen numbers of suits and cards can be resumed
    protected options(): SpiderVariant {
        const {suitCount, cardCount} = this.setup.values();
        return {suitCount, cardCount};
    }

    variant() {
        return this.options();
    }

    protected sameVariant(a: SpiderVariant, b: SpiderVariant) {
        return sameVariant(a, b);
    }

    // the time played shows during the game, as chosen in the menu
    showClock() {
        return this.setup.values().choices.clock !== 0;
    }

    // the daily challenge of today, with the chosen numbers of suits and cards
    private dailyVariant(): SpiderVariant {
        return {...this.variant(), daily: this.getState().today};
    }

    canResumeDaily() {
        const {isStarted, savedVariants} = this.getState();
        const daily = this.dailyVariant();
        return !isStarted && savedVariants.some(saved => sameVariant(saved, daily));
    }

    startGame() {
        this.setState(state => ({...state, unlocked: []}));
        super.startGame();
    }

    resume() {
        this.setState(state => ({...state, unlocked: []}));
        super.resume();
    }

    // the challenge of the day it is now on the device, resumed when it was started, dealt otherwise
    dailyChallenge() {
        const today = dayOf(this.deps.clockService.now());
        this.setState(state => ({...state, isStarted: true, unlocked: [], today}));
        const daily = this.dailyVariant();
        if (this.getState().savedVariants.some(saved => sameVariant(saved, daily))) this.game.restore(daily);
        else this.game.deal(daily);
    }

    // the game is kept with the time played up to now
    goHome() {
        this.setState(state => ({...state, isStarted: false}));
        this.game.leave();
        this.deps.audioService.stopAll();
    }

    // the records keep the win, the progress what it adds: a day won, the achievements it unlocks
    private winRecorded({usedUndo, usedHint, ...win}: WonGame) {
        const state = this.getState();
        const {progress, unlocked} = progressAfterWin(state.progress, {...win, usedUndo, usedHint});
        this.setState({...state, wins: withWin(state.wins, win), progress, unlocked});
        this.deps.spiderRecordsService.save(this.getState().wins);
        this.deps.spiderProgressService.save(progress);
    }

    clearRecords() {
        this.setState(state => ({...state, wins: []}));
        this.deps.spiderRecordsService.save([]);
    }

    // the won game, with its place among the best ones of its kind by moves and by time, over the most important
    // period where it has one, and the best games of all time
    victory() {
        const win = this.game.getState().win;
        if (win === null) return null;
        const {wins, progress, unlocked} = this.getState();
        return {
            win,
            moveRank: bestRankOf(wins, win, "moves"),
            timeRank: bestRankOf(wins, win, "time"),
            bestMoves: topWins(wins, win, {measure: "moves"})[0] ?? null,
            bestTime: topWins(wins, win, {measure: "time"})[0] ?? null,
            // the best game of the daily challenge, this one included
            dailyBest: bestDailyWin(wins, win),
            streak: currentStreak(progress.streak, dayOf(win.wonAt)),
            bestStreak: progress.streak.best,
            unlocked,
        };
    }
}
