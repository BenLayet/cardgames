import {Store} from "@cardgames/table-kit/state/store.ts";
import type {GameId} from "@cardgames/game-api/games.model.ts";
import {gameDefinition} from "../../games.ts";
import {SettingsStore, type SettingsDependencies} from "./settings/settings.component.store.ts";
import {BattleStore, type BattleDependencies} from "@cardgames/battle";
import {EightsStore, type EightsDependencies} from "@cardgames/eights";
import {MemoryStore, type MemoryDependencies} from "@cardgames/memory";
import {PouilleuxStore, type PouilleuxDependencies} from "@cardgames/pouilleux";
import {SpiderStore, type SpiderDependencies} from "@cardgames/spider";
// new-game:imports (pnpm new-game adds the new games above this line)

export type AppDependencies = BattleDependencies & EightsDependencies & MemoryDependencies & PouilleuxDependencies
    & SettingsDependencies & SpiderDependencies
    // new-game:dependencies (pnpm new-game adds the new games above this line)
    ;

// the home page, or the game being set up or played
export type Page = "HOME" | GameId;

// The whole application: the page shown, the settings, and the screen of each game.
// Every part is created once, so that a game left keeps its choices and its state.
export class AppStore extends Store<{ page: Page }> {
    readonly settings: SettingsStore;
    readonly battle: BattleStore;
    readonly eights: EightsStore;
    readonly memory: MemoryStore;
    readonly pouilleux: PouilleuxStore;
    readonly spider: SpiderStore;
    // new-game:fields (pnpm new-game adds the new games above this line)

    constructor(deps: AppDependencies) {
        super({page: "HOME"});
        this.settings = new SettingsStore(deps);
        this.battle = new BattleStore(deps);
        this.eights = new EightsStore(deps);
        this.memory = new MemoryStore(deps);
        this.pouilleux = new PouilleuxStore(deps);
        this.spider = new SpiderStore(deps);
        // new-game:stores (pnpm new-game adds the new games above this line)
    }

    // a game that is not playable yet stays on the home page
    selectGame(gameId: GameId) {
        if (gameDefinition(gameId).available) this.setState({page: gameId});
    }

    // during development only (pnpm dev, /?game=<id>): a game opens even before it is listed on the home page
    openInDevelopment(gameId: GameId) {
        this.setState({page: gameId});
    }

    goHome() {
        this.setState({page: "HOME"});
    }
}
