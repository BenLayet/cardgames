import {Store} from "../../../state/store.ts";
import type {AudioService} from "../../../services/audio.service.ts";
import type {SpiderRecordsService} from "../../../services/spider-records.service.ts";
import {gameDefinition} from "../../../model/games.model.ts";
import {bestRankOf, type SpiderWin, topWins, withWin} from "../../../model/spider-records.model.ts";
import {sameVariant, type SpiderVariant} from "../../../model/spider.model.ts";
import {SetupStore, type SetupDependencies} from "../setup/setup.component.store.ts";
import {type GameDependencies, SpiderGameStore} from "./game/game.component.store.ts";

export type SpiderDependencies = GameDependencies & SetupDependencies & {
    audioService: AudioService,
    spiderRecordsService: SpiderRecordsService,
};

export type SpiderState = {
    // the game is played; otherwise its setup screen shows
    isStarted: boolean,
    // the numbers of suits and of cards that have a game in progress to resume
    savedVariants: SpiderVariant[],
    // the best won games of each kind
    wins: SpiderWin[],
};

// the won game, with its place among the best ones of its kind by moves and by time, over the most important period
// where it has one, and the best games of all time
export const victoryOf = (wins: SpiderWin[], win: SpiderWin) => ({
    win,
    moveRank: bestRankOf(wins, win, "moves"),
    timeRank: bestRankOf(wins, win, "time"),
    bestMoves: topWins(wins, win, {measure: "moves"})[0] ?? null,
    bestTime: topWins(wins, win, {measure: "time"})[0] ?? null,
});

// The Spider screen: its setup, then its game, and the records of the won games
export class SpiderStore extends Store<SpiderState> {
    readonly setup: SetupStore;
    readonly game: SpiderGameStore;

    private readonly deps: SpiderDependencies;

    constructor(deps: SpiderDependencies) {
        super({isStarted: false, savedVariants: deps.spiderSaveService.savedVariants(), wins: deps.spiderRecordsService.load()});
        this.deps = deps;
        this.setup = new SetupStore(gameDefinition("spider"), deps);
        this.game = new SpiderGameStore(deps, {
            gameSaved: () => this.gameSaved(),
            // a won game is not kept
            gameEnded: () => this.forgetSavedGame(),
            gameWon: win => this.winRecorded(win),
        });
    }

    // the numbers of suits and of cards chosen on the menu
    variant(): SpiderVariant {
        const {suitCount, cardCount} = this.setup.getState();
        return {suitCount, cardCount};
    }

    // only the game of the chosen numbers of suits and cards can be resumed
    canResume() {
        const {isStarted, savedVariants} = this.getState();
        return !isStarted && savedVariants.some(saved => sameVariant(saved, this.variant()));
    }

    victory() {
        const {win} = this.game.getState();
        return win === null ? null : victoryOf(this.getState().wins, win);
    }

    private gameSaved() {
        const variant = this.variant();
        this.setState(state => state.savedVariants.some(saved => sameVariant(saved, variant))
            ? state
            : {...state, savedVariants: [...state.savedVariants, variant]});
    }

    private forgetSavedGame() {
        const variant = this.variant();
        this.setState(state => ({...state, savedVariants: state.savedVariants.filter(saved => !sameVariant(saved, variant))}));
    }

    // the new game replaces the saved one with the same numbers of suits and cards;
    // it is kept, to be resumed, only from its first move
    startGame() {
        this.forgetSavedGame();
        this.setState(state => ({...state, isStarted: true}));
        this.game.deal(this.variant());
    }

    resume() {
        this.setState(state => ({...state, isStarted: true}));
        this.game.resume(this.variant());
    }

    goHome() {
        this.setState(state => ({...state, isStarted: false}));
        this.game.leave();
        this.deps.audioService.stopAll();
    }

    winRecorded(win: SpiderWin) {
        const wins = this.setState(state => ({...state, wins: withWin(state.wins, win)})).wins;
        this.deps.spiderRecordsService.save(wins);
    }

    clearRecords() {
        this.setState(state => ({...state, wins: []}));
        this.deps.spiderRecordsService.save([]);
    }
}
