import {GameScreenStore, type ScreenDependencies} from "@cardgames/table-kit/game-screen.store.ts";
import {type PouilleuxSaveService, pouilleuxVariant, type PouilleuxVariant, samePouilleuxVariant} from "../domain/pouilleux-save.service.ts";
import {type GameDependencies, PouilleuxGameStore, type PouilleuxPlayers} from "./game/game.component.store.ts";
import {pouilleuxGame} from "../definition.ts";

export type PouilleuxDependencies = ScreenDependencies & GameDependencies & { pouilleuxSaveService: PouilleuxSaveService };

// The Old Maid screen: its setup, then its game
export class PouilleuxStore extends GameScreenStore<PouilleuxPlayers, PouilleuxVariant> {
    readonly game: PouilleuxGameStore;

    constructor(deps: PouilleuxDependencies) {
        super(pouilleuxGame, deps, deps.pouilleuxSaveService.savedVariants(), {});
        this.game = new PouilleuxGameStore(deps, this.listener);
    }

    // who plays each seat: humans and computers; the name typed for each human,
    // null for a computer and for a human named after their number
    protected options(): PouilleuxPlayers {
        const {seats, seatNames} = this.setup.values();
        return {seats, playerNames: seatNames.map((name, seat) => seats[seat] === "human" ? name : null)};
    }

    variant() {
        return pouilleuxVariant(this.options().seats);
    }

    protected sameVariant(a: PouilleuxVariant, b: PouilleuxVariant) {
        return samePouilleuxVariant(a, b);
    }
}
