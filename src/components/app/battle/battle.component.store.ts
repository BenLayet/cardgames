import {Store} from "../../../state/store.ts";
import type {AudioService} from "../../../services/audio.service.ts";
import type {SchedulerService} from "../../../services/scheduler.service.ts";
import {battleVariant, type BattleVariant, sameBattleVariant} from "../../../services/battle-save.service.ts";
import {gameDefinition} from "../../../model/games.model.ts";
import {SetupStore, type SetupDependencies} from "../setup/setup.component.store.ts";
import {BattleGameStore, type GameDependencies} from "./game/game.component.store.ts";

export type BattleDependencies = GameDependencies & SetupDependencies & {
    audioService: AudioService,
    schedulerService: SchedulerService,
};

export type BattleState = {
    // the game is played; otherwise its setup screen shows
    isStarted: boolean,
    // the kinds of game (players and number of cards) that have a game to resume
    savedVariants: BattleVariant[],
};

// The Bataille screen: its setup, then its game
export class BattleStore extends Store<BattleState> {
    readonly setup: SetupStore;
    readonly game: BattleGameStore;
    private readonly deps: BattleDependencies;

    constructor(deps: BattleDependencies) {
        super({isStarted: false, savedVariants: deps.battleSaveService.savedVariants()});
        this.deps = deps;
        this.setup = new SetupStore(gameDefinition("bataille"), deps);
        this.game = new BattleGameStore(deps, {
            gameSaved: () => this.gameSaved(),
            // an ended game is not kept
            gameEnded: () => this.forgetSavedGame(),
        });
    }

    // one human against the computer, or only humans, with the names typed on the menu
    private players() {
        const {seats, seatNames, cardCount} = this.setup.view();
        return {isSolo: seats.includes("computer"), playerCount: seats.length, playerNames: seatNames, cardCount};
    }

    // the kind of game chosen on the menu: one game of each kind can be resumed
    variant(): BattleVariant {
        const {isSolo, playerCount, cardCount} = this.players();
        return battleVariant(isSolo, playerCount, cardCount);
    }

    canResume() {
        const {isStarted, savedVariants} = this.getState();
        return !isStarted && savedVariants.some(saved => sameBattleVariant(saved, this.variant()));
    }

    private gameSaved() {
        const variant = this.variant();
        this.setState(state => state.savedVariants.some(saved => sameBattleVariant(saved, variant))
            ? state
            : {...state, savedVariants: [...state.savedVariants, variant]});
    }

    private forgetSavedGame() {
        const variant = this.variant();
        this.setState(state => ({...state, savedVariants: state.savedVariants.filter(saved => !sameBattleVariant(saved, variant))}));
    }

    // the new game replaces the saved one of the same kind once it is dealt
    startGame() {
        this.forgetSavedGame();
        this.setState(state => ({...state, isStarted: true}));
        this.game.deal(this.players());
    }

    resume() {
        this.setState(state => ({...state, isStarted: true}));
        this.game.restore(this.players());
    }

    // the game may be left in the middle of a round
    goHome() {
        this.setState(state => ({...state, isStarted: false}));
        this.deps.schedulerService.cancelAll();
        this.deps.audioService.stopAll();
    }
}
