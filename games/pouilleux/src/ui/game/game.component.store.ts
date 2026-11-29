import {Store, valuesOf} from "@cardgames/table-kit/state/store.ts";
import {type Card} from "@cardgames/game-api/deck.model.ts";
import type {SeatKind} from "@cardgames/game-api/games.model.ts";
import {applyMove, computerMove, dealPouilleux, isPair, type PouilleuxMove, viewOf} from "../../domain/pouilleux.model.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {SchedulerService} from "@cardgames/game-api/services/scheduler.service.ts";
import {type PouilleuxSaveService, pouilleuxVariant} from "../../domain/pouilleux-save.service.ts";
import type {GameListener} from "@cardgames/table-kit/game-screen.store.ts";
import {initialState, type State} from "./game.component.state.ts";
import {selectors} from "./game.component.selectors.ts";

export type GameDependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    pouilleuxSaveService: PouilleuxSaveService,
};

// the players: who plays each seat, the first one always a human, and the names typed on the setup screen
// (null for a computer and for a player named after their number)
export type PouilleuxPlayers = { seats: SeatKind[], playerNames: (string | null)[] };

// how long the computer hesitates before each move, so that the players can follow it: longer before it draws
export const COMPUTER_DELAY_MS = 1100;
const COMPUTER_DELAYS_MS: Record<PouilleuxMove["type"], number> = {draw: COMPUTER_DELAY_MS, pair: 700, endTurn: 800};

const forgetSelection = (state: State) => {
    state.selected = null;
    state.isNotAPair = false;
};

// A game of Old Maid. What the player does: draw the card at a place of the next player's hand; touch a card of
// their hand, then the one that makes a pair with it to lay them down; end their turn; between humans, the next
// player shows their hand once the device is in their hands.
export class PouilleuxGameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: GameListener;

    constructor(deps: GameDependencies, listener: GameListener) {
        super(initialState);
        this.deps = deps;
        this.listener = listener;
    }

    values = () => valuesOf(selectors, this.getState());

    deal({seats, playerNames}: PouilleuxPlayers) {
        const variant = pouilleuxVariant(seats);
        this.setState({...initialState, seats, playerNames, variant});
        this.deps.schedulerService.cancelAll();
        // a new game replaces the one of the same kind that could be resumed, once it is played
        this.deps.pouilleuxSaveService.clear(variant);
        // the cards come from their seed alone: the same seed deals the same game again (CLAUDE.md §9)
        const seed = Math.floor(Math.random() * 2 ** 31);
        this.update(state => {
            state.game = dealPouilleux(seats.length, seed);
        });
        // a computer may be the first one to play
        this.computerLater();
    }

    // the game of the kind chosen on the menu goes on, with the names typed on the menu, which may have changed since
    restore({seats, playerNames}: PouilleuxPlayers) {
        const variant = pouilleuxVariant(seats);
        this.update(state => {
            state.variant = variant;
        });
        this.deps.schedulerService.cancelAll();
        const saved = this.deps.pouilleuxSaveService.load(variant);
        // a game of other players is not this one
        if (saved?.game.hands.length !== seats.length) return;
        this.update(state => {
            state.game = saved.game;
            state.seats = seats;
            state.playerNames = playerNames;
            state.moveCount = saved.moveCount;
            state.isHandShown = false;
            state.isRestored = true;
            forgetSelection(state);
        });
        this.computerLater();
    }

    showHand() {
        this.update(state => {
            state.isHandShown = true;
        });
    }

    // a human draws a card of the hand of the next player
    draw(index: number) {
        const values = this.values();
        const from = values.target;
        if (values.canDraw && from !== null && index >= 0 && index < (values.handCounts[from] ?? 0)) {
            this.play({type: "draw", index});
        }
    }

    // the first card of a pair, or another one instead; touched again, it is put back
    selectCard(card: Card) {
        const values = this.values();
        if (!values.canLayPairs || !values.hand.includes(card)) return;
        this.update(state => {
            const previous = state.selected;
            state.isNotAPair = previous !== null && previous !== card && !isPair(previous, card);
            state.selected = previous === card ? null : card;
        });
    }

    // a human lays down two cards of their hand that make a pair
    layPair(a: Card, b: Card) {
        const values = this.values();
        if (values.canLayPairs && values.hand.includes(a) && values.hand.includes(b) && isPair(a, b)) {
            this.play({type: "pair", seat: values.viewer, cards: [a, b]});
        }
    }

    endTurn() {
        if (this.values().canEndTurn) this.play({type: "endTurn"});
    }

    // the computer whose turn it is plays after a while, unless something else was played meanwhile;
    // it plays from what it may see of the game, as a player on a server would
    private computerLater() {
        const {game, moveCount: step} = this.getState();
        if (!this.values().isComputerTurn || game === null) return;
        const planned = computerMove(viewOf(game, game.turn), () => 0);
        if (planned === null) return;
        this.deps.schedulerService.schedule(() => {
            const {game, moveCount} = this.getState();
            if (game === null || step !== moveCount || !this.values().isComputerTurn) return;
            const move = computerMove(viewOf(game, game.turn), Math.random);
            if (move !== null) this.play(move);
        }, COMPUTER_DELAYS_MS[planned.type]);
    }

    // a move of the rules, applied by applyMove (pouilleux.model.ts): plain data, ready to be sent to other players
    play(move: PouilleuxMove) {
        this.update(state => {
            if (state.game === null) return;
            const before = state.game;
            const after = applyMove(before, move);
            if (after === before) return;
            state.game = after;
            state.moveCount++;
            // the seat of the selected card: the hand at the bottom, once the move is played
            const viewer = selectors.viewer(state);
            const selected = state.selected;
            if (move.type === "pair" || (selected !== null && !after.hands[viewer]?.includes(selected))) forgetSelection(state);
            // between humans, the hand of the next player stays hidden until the device is in their hands
            if (after.turn !== before.turn) {
                state.isHandShown = false;
                forgetSelection(state);
            }
        });
        if (move.type === "pair") this.deps.audioService.playPop();
        else if (move.type === "draw") this.deps.audioService.playCardSlide();
        const values = this.values();
        if (values.hasGameEnded) {
            this.ended();
            return;
        }
        // the game is saved after each move: a game where nobody has played yet is not kept
        const {variant} = this.getState();
        const saved = values.savedGame;
        if (variant !== null && saved !== null) {
            this.deps.pouilleuxSaveService.save(variant, saved);
            this.listener.gameSaved();
        }
        this.computerLater();
    }

    // an ended game is not kept; against computers, the crowd is disappointed when the single human keeps the jack
    private ended() {
        const {variant} = this.getState();
        if (variant !== null) this.deps.pouilleuxSaveService.clear(variant);
        const values = this.values();
        if (values.isSingleHuman && values.loser === values.viewer) this.deps.audioService.playCrowdDisappointment();
        else this.deps.audioService.playApplause();
        this.listener.gameEnded();
    }
}
