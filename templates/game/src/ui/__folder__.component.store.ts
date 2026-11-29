import {GameScreenStore, type ScreenDependencies} from "@cardgames/table-kit/game-screen.store.ts";
import {type __Name__SaveService, same__Name__Variant, type __Name__Variant} from "../domain/__folder__-save.service.ts";
import {type GameDependencies, __Name__GameStore, type __Name__Players} from "./game/game.component.store.ts";
import {__name__Game} from "../definition.ts";

export type __Name__Dependencies = ScreenDependencies & GameDependencies & { __name__SaveService: __Name__SaveService };

// The __English__ screen: its setup screen (shared Setup), then its game
export class __Name__Store extends GameScreenStore<__Name__Players, __Name__Variant> {
    readonly game: __Name__GameStore;

    constructor(deps: __Name__Dependencies) {
        super(__name__Game, deps, deps.__name__SaveService.savedVariants(), {});
        this.game = new __Name__GameStore(deps, this.listener);
    }

    // what the game needs from the choices of the setup screen
    protected options(): __Name__Players {
        return {playerNames: this.setup.values().seatNames};
    }

    variant(): __Name__Variant {
        return {players: this.options().playerNames.length};
    }

    protected sameVariant(a: __Name__Variant, b: __Name__Variant) {
        return same__Name__Variant(a, b);
    }
}
