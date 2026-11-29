import {GameScreenStore, type ScreenDependencies} from "@cardgames/table-kit/game-screen.store.ts";
import {type MemorySaveService, memoryVariant, type MemoryVariant, sameMemoryVariant} from "../domain/memory-save.service.ts";
import {type GameDependencies, MemoryGameStore, type MemoryPlayers} from "./game/game.component.store.ts";
import {memoryGame} from "../definition.ts";

export type MemoryDependencies = ScreenDependencies & GameDependencies & { memorySaveService: MemorySaveService };

// The Memory screen: its setup, then its game
export class MemoryStore extends GameScreenStore<MemoryPlayers, MemoryVariant> {
    readonly game: MemoryGameStore;

    constructor(deps: MemoryDependencies) {
        super(memoryGame, deps, deps.memorySaveService.savedVariants(), {});
        this.game = new MemoryGameStore(deps, this.listener);
    }

    // the name shown for each seat: a single seat is a player alone
    protected options(): MemoryPlayers {
        const {cardCount, seatNames} = this.setup.values();
        return {cardCount, playerNames: seatNames};
    }

    variant() {
        const {cardCount, playerNames} = this.options();
        return memoryVariant(playerNames.length, cardCount);
    }

    protected sameVariant(a: MemoryVariant, b: MemoryVariant) {
        return sameMemoryVariant(a, b);
    }
}
