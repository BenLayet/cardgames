import {Store, valuesOf} from "@cardgames/table-kit/state/store.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {SchedulerService} from "@cardgames/game-api/services/scheduler.service.ts";
import {type MemorySaveService, memoryVariant} from "../../domain/memory-save.service.ts";
import {applyMove, dealMemory, type MemoryMove} from "../../domain/memory.model.ts";
import type {GameListener} from "@cardgames/table-kit/game-screen.store.ts";
import {initialState, type State} from "./game.component.state.ts";
import {selectors} from "./game.component.selectors.ts";

export type GameDependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    memorySaveService: MemorySaveService,
};

// the players: the name typed for each seat on the setup screen, null for a player named after their number;
// a single seat is a player alone, who counts their attempts
export type MemoryPlayers = { cardCount: number, playerNames: (string | null)[] };

// how long two cards that do not match stay face up, to be remembered, before they are turned back on their own
export const HIDE_DELAY_MS = 2000;
const HIDE: MemoryMove = {type: "hide"};

// A game of Memory: a grid of cards face down, turned over two by two
export class MemoryGameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: GameListener;

    constructor(deps: GameDependencies, listener: GameListener) {
        super(initialState);
        this.deps = deps;
        this.listener = listener;
    }

    values = () => valuesOf(selectors, this.getState());

    // seed: to deal a grid already played again; without it, a new grid is dealt
    deal({cardCount, playerNames, seed}: MemoryPlayers & { seed?: number }) {
        const variant = memoryVariant(playerNames.length, cardCount);
        this.setState({...initialState, playerNames, variant});
        this.deps.schedulerService.cancelAll();
        // a new game replaces the one of the same kind that could be resumed, once it is played
        this.deps.memorySaveService.clear(variant);
        // the grid comes from its seed alone: the same seed deals the same grid again (CLAUDE.md §9)
        const dealSeed = seed ?? Math.floor(Math.random() * 2 ** 31);
        this.update(state => {
            state.seed = dealSeed;
            state.game = dealMemory(variant.cardCount, playerNames.length, dealSeed);
        });
    }

    // the game of the kind chosen on the menu goes on, with the names typed on the menu, which may have changed since
    restore({cardCount, playerNames}: MemoryPlayers) {
        const variant = memoryVariant(playerNames.length, cardCount);
        this.update(state => {
            state.variant = variant;
        });
        this.deps.schedulerService.cancelAll();
        const saved = this.deps.memorySaveService.load(variant);
        // a game of another number of players is not this one
        if (saved?.game.pairs.length !== playerNames.length) return;
        this.update(state => {
            state.game = saved.game;
            state.seed = saved.seed;
            state.playerNames = playerNames;
            state.moveCount = saved.moveCount;
            state.lastMoveFoundPair = false;
            state.isRestored = true;
        });
        // two cards that do not match left face up are turned back later
        this.hideLater();
    }

    // the same grid again, from its seed
    replay() {
        this.deps.audioService.stopAll();
        const {variant, playerNames, seed} = this.getState();
        this.deal({cardCount: variant?.cardCount ?? 0, playerNames, seed});
    }

    // a tap turns a card over, or turns back the two cards that do not match; any other tap does nothing
    placeClicked(index: number) {
        const move = this.values().clickMoves.at(index) ?? null;
        if (move !== null) this.play(move);
    }

    private hideLater() {
        if (!this.values().isWaitingToHide) return;
        const step = this.getState().moveCount;
        // without a tap, the two cards that do not match are turned back on their own
        this.deps.schedulerService.schedule(() => {
            if (this.values().isWaitingToHide && step === this.getState().moveCount) this.play(HIDE);
        }, HIDE_DELAY_MS);
    }

    // a move of the rules, applied by applyMove (memory.model.ts): plain data, ready to be sent to other players
    play(move: MemoryMove) {
        this.update(state => {
            if (state.game === null) return;
            const before = state.game.pairs.reduce((sum, count) => sum + count, 0);
            state.game = applyMove(state.game, move);
            state.lastMoveFoundPair = state.game.pairs.reduce((sum, count) => sum + count, 0) > before;
            state.moveCount++;
        });
        const values = this.values();
        if (move.type === "flip") {
            if (values.lastMoveFoundPair) this.deps.audioService.playCheer();
            else this.deps.audioService.playCardSlide();
        }
        this.hideLater();
        if (values.hasGameEnded) {
            this.ended();
            return;
        }
        // the game is saved after each move: a game where nobody has played yet is not kept
        const {variant} = this.getState();
        const saved = values.savedGame;
        if (variant !== null && saved !== null) {
            this.deps.memorySaveService.save(variant, saved);
            this.listener.gameSaved();
        }
    }

    // an ended game is not kept
    private ended() {
        const {variant} = this.getState();
        if (variant !== null) this.deps.memorySaveService.clear(variant);
        this.deps.audioService.playApplause();
        this.listener.gameEnded();
    }
}
