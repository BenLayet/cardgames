import {Store} from "../../state/store.ts";
import {gameDefinition, type GameId} from "../../model/games.model.ts";
import {SettingsStore, type SettingsDependencies} from "./settings/settings.component.store.ts";
import {BattleStore, type BattleDependencies} from "./battle/battle.component.store.ts";
import {SpiderStore, type SpiderDependencies} from "./spider/spider.component.store.ts";

export type AppDependencies = BattleDependencies & SettingsDependencies & SpiderDependencies;

// the home page, or the game being set up or played
export type Page = "HOME" | GameId;

// The whole application: the page shown, the settings, and each game with its setup.
// Every part is created once, so that a game left keeps its choices and its state.
export class AppStore extends Store<{ page: Page }> {
    readonly settings: SettingsStore;
    readonly battle: BattleStore;
    readonly spider: SpiderStore;

    constructor(dependencies: AppDependencies) {
        super({page: "HOME"});
        this.settings = new SettingsStore(dependencies);
        this.battle = new BattleStore(dependencies);
        this.spider = new SpiderStore(dependencies);
    }

    // a game that is not playable yet stays on the home page
    selectGame(gameId: GameId) {
        if (gameDefinition(gameId).available) this.setState({page: gameId});
    }

    goHome() {
        this.setState({page: "HOME"});
    }
}
