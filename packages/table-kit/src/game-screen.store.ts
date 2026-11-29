import {Store} from "./state/store.ts";
import type {GameDefinition} from "@cardgames/game-api/games.model.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {SchedulerService} from "@cardgames/game-api/services/scheduler.service.ts";
import {SetupStore, type SetupDependencies} from "./setup/setup.component.store.ts";

export type ScreenDependencies = SetupDependencies & {
    audioService: AudioService,
    // the steps a game has planned, forgotten when it is left (a game without any has none)
    schedulerService?: SchedulerService,
};

// what a game tells the screen around it
export type GameListener = {
    // the game is kept, to be resumed: after each move
    gameSaved: () => void,
    // an ended game is not kept
    gameEnded: () => void,
};

// what the screen asks of its game, with the options chosen on the setup screen
export type ScreenGame<Options> = {
    deal: (options: Options) => void,
    // the saved game of the kind chosen goes on
    restore: (options: Options) => void,
};

export type ScreenState<Variant> = {
    // the game is played; otherwise its setup screen shows
    isStarted: boolean,
    // the kinds of game (players, number of cards...) that have a game to resume
    savedVariants: Variant[],
};

// The screen of a game: its setup screen, then the game itself.
// A game of each kind (each variant) can be resumed: the kind chosen on the setup screen says which one.
export abstract class GameScreenStore<Options, Variant, Extra extends object = object> extends Store<ScreenState<Variant> & Extra> {
    readonly setup: SetupStore;
    abstract readonly game: ScreenGame<Options>;
    protected readonly screenDeps: ScreenDependencies;

    protected constructor(game: GameDefinition, deps: ScreenDependencies, savedVariants: Variant[], extra: Extra) {
        super({isStarted: false, savedVariants, ...extra});
        this.screenDeps = deps;
        this.setup = new SetupStore(game, deps);
    }

    // what the game needs from the choices of the setup screen
    protected abstract options(): Options;

    // the kind of game chosen on the setup screen
    abstract variant(): Variant;

    protected abstract sameVariant(a: Variant, b: Variant): boolean;

    readonly listener: GameListener = {
        gameSaved: () => this.gameSaved(this.variant()),
        gameEnded: () => this.forget(this.variant()),
    };

    canResume() {
        const {isStarted, savedVariants} = this.getState();
        const variant = this.variant();
        return !isStarted && savedVariants.some(saved => this.sameVariant(saved, variant));
    }

    protected gameSaved(variant: Variant) {
        this.update(state => {
            if (!state.savedVariants.some(saved => this.sameVariant(saved as Variant, variant))) {
                (state.savedVariants as Variant[]).push(variant);
            }
        });
    }

    protected forget(variant: Variant) {
        this.setState(state => ({...state, savedVariants: state.savedVariants.filter(saved => !this.sameVariant(saved, variant))}));
    }

    // the new game replaces the saved one of the same kind; it is kept, to be resumed, only from its first move
    startGame() {
        this.forget(this.variant());
        this.setState(state => ({...state, isStarted: true}));
        this.game.deal(this.options());
    }

    resume() {
        this.setState(state => ({...state, isStarted: true}));
        this.game.restore(this.options());
    }

    // from the end of a game: a new game with the same options
    playAgain() {
        this.screenDeps.audioService.stopAll();
        this.startGame();
    }

    // back to the setup screen; the game may be left in the middle of a move, and stays saved
    goHome() {
        this.setState(state => ({...state, isStarted: false}));
        this.screenDeps.schedulerService?.cancelAll();
        this.screenDeps.audioService.stopAll();
    }
}
