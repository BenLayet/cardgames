import {GameScreenStore, type ScreenDependencies} from "@cardgames/table-kit/game-screen.store.ts";
import {type EightsSaveService, eightsVariant, type EightsVariant, sameEightsVariant} from "../domain/eights-save.service.ts";
import {EightsGameStore, type EightsPlayers, type GameDependencies} from "./game/game.component.store.ts";
import {eightsGame} from "../definition.ts";

export type EightsDependencies = ScreenDependencies & GameDependencies & { eightsSaveService: EightsSaveService };

// The Crazy Eights screen: its setup, then its game
export class EightsStore extends GameScreenStore<EightsPlayers, EightsVariant> {
    readonly game: EightsGameStore;

    constructor(deps: EightsDependencies) {
        super(eightsGame, deps, deps.eightsSaveService.savedVariants(), {});
        this.game = new EightsGameStore(deps, this.listener);
    }

    // one human against the computer, or only humans; the name shown for each seat, the computer's included
    protected options(): EightsPlayers {
        const {seats, seatNames} = this.setup.values();
        return {isSolo: seats.includes("computer"), playerNames: seatNames};
    }

    variant() {
        const {isSolo, playerNames} = this.options();
        return eightsVariant(isSolo, playerNames.length);
    }

    protected sameVariant(a: EightsVariant, b: EightsVariant) {
        return sameEightsVariant(a, b);
    }
}
