import {Store} from "@cardgames/table-kit/state/store.ts";
import type {GameId} from "@cardgames/game-api/games.model.ts";
import {gameDefinition} from "../../games.ts";
import {SettingsStore, type SettingsDependencies} from "./settings/settings.component.store.ts";
import {BattleStore, type BattleDependencies} from "@cardgames/battle/ui/battle.component.store.ts";
import {EightsStore, type EightsDependencies} from "@cardgames/eights/ui/eights.component.store.ts";
import {MemoryStore, type MemoryDependencies} from "@cardgames/memory/ui/memory.component.store.ts";
import {PouilleuxStore, type PouilleuxDependencies} from "@cardgames/pouilleux/ui/pouilleux.component.store.ts";
import {SpiderStore, type SpiderDependencies} from "@cardgames/spider/ui/spider.component.store.ts";

export type AppDependencies = BattleDependencies & EightsDependencies & MemoryDependencies & PouilleuxDependencies
    & SettingsDependencies & SpiderDependencies;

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

    constructor(deps: AppDependencies) {
        super({page: "HOME"});
        this.settings = new SettingsStore(deps);
        this.battle = new BattleStore(deps);
        this.eights = new EightsStore(deps);
        this.memory = new MemoryStore(deps);
        this.pouilleux = new PouilleuxStore(deps);
        this.spider = new SpiderStore(deps);
    }

    // a game that is not playable yet stays on the home page
    selectGame(gameId: GameId) {
        if (gameDefinition(gameId).available) this.setState({page: gameId});
    }

    goHome() {
        this.setState({page: "HOME"});
    }
}
