import {GameScreenStore, type ScreenDependencies} from "@cardgames/table-kit/game-screen.store.ts";
import {type BattleSaveService, battleVariant, type BattleVariant, sameBattleVariant} from "../domain/battle-save.service.ts";
import {type BattlePlayers, BattleGameStore, type GameDependencies} from "./game/game.component.store.ts";
import {battleGame} from "../definition.ts";

export type BattleDependencies = ScreenDependencies & GameDependencies & { battleSaveService: BattleSaveService };
type BattleOptions = BattlePlayers & { cardCount: number, playerCount: number };

// The Bataille screen: its setup, then its game
export class BattleStore extends GameScreenStore<BattleOptions, BattleVariant> {
    readonly game: BattleGameStore;

    constructor(deps: BattleDependencies) {
        super(battleGame, deps, deps.battleSaveService.savedVariants(), {});
        this.game = new BattleGameStore(deps, this.listener);
    }

    // one human against the computer, or only humans, with the names typed on the menu;
    // the other choices of the menu: the rounds of a quick game (0: to the end), the jokers added
    protected options(): BattleOptions {
        const {seats, seatNames, cardCount, choices} = this.setup.values();
        const {rounds = 0, jokers = 0} = choices;
        return {isSolo: seats.includes("computer"), playerCount: seats.length, playerNames: seatNames, cardCount, rounds, jokers};
    }

    variant() {
        const {isSolo, playerCount, cardCount, rounds, jokers} = this.options();
        return battleVariant(isSolo, playerCount, cardCount, {rounds, jokers});
    }

    protected sameVariant(a: BattleVariant, b: BattleVariant) {
        return sameBattleVariant(a, b);
    }
}
