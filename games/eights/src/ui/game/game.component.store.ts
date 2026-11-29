import {Store, valuesOf} from "@cardgames/table-kit/state/store.ts";
import type {Card, Suit} from "@cardgames/game-api/deck.model.ts";
import {applyMove, computerMove, dealEights, type EightsMove, isEight, viewOf} from "../../domain/eights.model.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {SchedulerService} from "@cardgames/game-api/services/scheduler.service.ts";
import {eightsVariant, type EightsSaveService} from "../../domain/eights-save.service.ts";
import type {GameListener} from "@cardgames/table-kit/game-screen.store.ts";
import {COMPUTER_SEAT, initialState, type State} from "./game.component.state.ts";
import {selectors} from "./game.component.selectors.ts";

export type GameDependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    eightsSaveService: EightsSaveService,
};

// the players: one human against the computer, which plays the second seat, or 2 to 6 humans,
// with the names typed on the setup screen (null for a player named after their number)
export type EightsPlayers = { isSolo: boolean, playerNames: (string | null)[] };

// how long the computer thinks before each move, so that the player can follow it
export const COMPUTER_DELAY_MS = 900;

// A game of Crazy Eights. What the player does: lay a card (naming a suit with an eight), draw, pass;
// between humans, the next player shows their hand once the device is in their hands.
export class EightsGameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: GameListener;

    constructor(deps: GameDependencies, listener: GameListener) {
        super(initialState);
        this.deps = deps;
        this.listener = listener;
    }

    values = () => valuesOf(selectors, this.getState());

    deal({isSolo, playerNames}: EightsPlayers) {
        const variant = eightsVariant(isSolo, playerNames.length);
        this.setState({...initialState, isSolo, playerNames, variant});
        this.deps.schedulerService.cancelAll();
        // a new game replaces the one of the same kind that could be resumed, once it is played
        this.deps.eightsSaveService.clear(variant);
        // the cards come from their seed alone: the same seed deals the same game again (CLAUDE.md §9)
        const seed = Math.floor(Math.random() * 2 ** 31);
        this.update(state => {
            state.game = dealEights(playerNames.length, seed);
        });
    }

    // the game of the kind chosen on the menu goes on, with the names typed on the menu, which may have changed since
    restore({isSolo, playerNames}: EightsPlayers) {
        const variant = eightsVariant(isSolo, playerNames.length);
        this.update(state => {
            state.variant = variant;
        });
        this.deps.schedulerService.cancelAll();
        const saved = this.deps.eightsSaveService.load(variant);
        // a game of another number of players is not this one
        if (saved?.game.hands.length !== playerNames.length) return;
        this.update(state => {
            state.game = saved.game;
            state.isSolo = isSolo;
            state.playerNames = playerNames;
            state.moveCount = saved.moveCount;
            state.isHandShown = false;
            state.lastMove = null;
            state.isRestored = true;
        });
        this.computerLater();
    }

    // a human lays a card that can be laid, naming a suit with an eight
    playCard(card: Card, suit?: Suit) {
        if (this.values().playableCards.includes(card) && (suit !== undefined) === isEight(card)) {
            this.play({type: "play", card, ...(suit === undefined ? {} : {suit})});
        }
    }

    draw() {
        if (this.values().canDraw) this.play({type: "draw"});
    }

    pass() {
        if (this.values().canPass) this.play({type: "pass"});
    }

    showHand() {
        this.update(state => {
            state.isHandShown = true;
        });
    }

    // the computer plays after a while, unless something else was played meanwhile;
    // it chooses its move from what it may see of the game, as a player on a server would
    private computerLater() {
        if (!this.values().isComputerTurn) return;
        const step = this.getState().moveCount;
        this.deps.schedulerService.schedule(() => {
            const {game, moveCount} = this.getState();
            if (game === null || step !== moveCount || !this.values().isComputerTurn) return;
            this.play(computerMove(viewOf(game, COMPUTER_SEAT)));
        }, COMPUTER_DELAY_MS);
    }

    // a move of the rules, applied by applyMove (eights.model.ts): plain data, ready to be sent to other players
    play(move: EightsMove) {
        this.update(state => {
            if (state.game === null) return;
            const before = state.game;
            const after = applyMove(before, move);
            if (after === before) return;
            state.game = after;
            state.moveCount++;
            state.lastMove = {seat: before.turn, type: move.type, ...(move.type === "play" && move.suit ? {suit: move.suit} : {})};
            // between humans, the hand of the next player stays hidden until the device is in their hands
            if (after.turn !== before.turn) state.isHandShown = false;
        });
        this.deps.audioService.playCardSlide();
        const values = this.values();
        if (values.hasGameEnded) {
            this.ended();
            return;
        }
        // the game is saved after each move: a game where nobody has played yet is not kept
        const {variant} = this.getState();
        const saved = values.savedGame;
        if (variant !== null && saved !== null) {
            this.deps.eightsSaveService.save(variant, saved);
            this.listener.gameSaved();
        }
        this.computerLater();
    }

    // an ended game is not kept; the crowd is disappointed when the computer wins
    private ended() {
        const {variant, isSolo} = this.getState();
        if (variant !== null) this.deps.eightsSaveService.clear(variant);
        if (isSolo && this.values().winner === COMPUTER_SEAT) this.deps.audioService.playCrowdDisappointment();
        else this.deps.audioService.playApplause();
        this.listener.gameEnded();
    }
}
