import {Store, valuesOf} from "@cardgames/table-kit/state/store.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {GameListener} from "@cardgames/table-kit/game-screen.store.ts";
import type {__Name__SaveService} from "../../domain/__folder__-save.service.ts";
import {applyMove, deal__Name__, type __Name__Move} from "../../domain/__folder__.model.ts";
import {initialState, type State} from "./game.component.state.ts";
import {selectors} from "./game.component.selectors.ts";

export type GameDependencies = {
    audioService: AudioService,
    __name__SaveService: __Name__SaveService,
};

// the players: the name typed for each seat on the setup screen, null for a player named after their number
export type __Name__Players = { playerNames: (string | null)[] };


// A game of __English__: it holds where the cards are, the view animates them (CLAUDE.md §7)
export class __Name__GameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: GameListener;

    constructor(deps: GameDependencies, listener: GameListener) {
        super(initialState);
        this.deps = deps;
        this.listener = listener;
    }

    values = () => valuesOf(selectors, this.getState());

    deal({playerNames}: __Name__Players) {
        const variant = {players: playerNames.length};
        // a new game replaces the one of the same kind that could be resumed, once it is played
        this.deps.__name__SaveService.clear(variant);
        // the deal comes from its seed alone: randomness stays out of the rules (CLAUDE.md §9)
        const seed = Math.floor(Math.random() * 2 ** 31);
        this.setState({...initialState, playerNames, variant, seed, game: deal__Name__(playerNames.length, seed)});
    }

    // the game of the kind chosen on the menu goes on, with the names typed on the menu
    restore({playerNames}: __Name__Players) {
        const variant = {players: playerNames.length};
        const saved = this.deps.__name__SaveService.load(variant);
        if (saved?.game.piles.length !== playerNames.length) {
            this.deal({playerNames});
            return;
        }
        this.setState({...initialState, game: saved.game, seed: saved.seed, playerNames, variant, moveCount: saved.moveCount, isRestored: true});
    }

    // the buttons of the table, for the player whose turn it is
    draw() {
        this.play({type: "draw"});
    }

    pass() {
        this.play({type: "pass"});
    }

    // a move of the rules, applied by applyMove: plain data, ready to be sent to other players
    play(move: __Name__Move) {
        const {game} = this.getState();
        if (game === null) return;
        const next = applyMove(game, move);
        // a move the rules refuse changes nothing
        if (next === game) return;
        this.update(state => {
            state.game = next;
            state.moveCount++;
        });
        if (move.type === "draw") this.deps.audioService.playCardSlide();
        const values = this.values();
        const {variant} = this.getState();
        if (values.hasGameEnded) {
            // an ended game is not kept
            if (variant !== null) this.deps.__name__SaveService.clear(variant);
            this.deps.audioService.playApplause();
            this.listener.gameEnded();
            return;
        }
        // the game is saved after each move: a game where nobody has played yet is not kept
        if (variant !== null && values.savedGame !== null) {
            this.deps.__name__SaveService.save(variant, values.savedGame);
            this.listener.gameSaved();
        }
    }
}
