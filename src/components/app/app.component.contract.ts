import type {EventsContract} from "@softer-components/types";

import type {BattleContract} from "./battle";
import type {EightsContract} from "./eights";
import type {MemoryContract} from "./memory";
import type {PouilleuxContract} from "./pouilleux";
import type {SettingsContract} from "./settings";
import type {SpiderContract} from "./spider";
import type {Values} from "./app.component.selectors";
import type {GameId} from "../../model/games.model.ts";

export const uiEvents = ["displayed", "gameSelected"] as const;
export const allEvents = [
    ...uiEvents,
    "homeRequested",
] as const;
export type Events = EventsContract<
    typeof allEvents, { gameSelected: GameId }, typeof uiEvents
>;

export type Children = {
    battle: BattleContract;
    eights: EightsContract;
    memory: MemoryContract;
    pouilleux: PouilleuxContract;
    settings: SettingsContract;
    spider: SpiderContract;
};

export type Contract = {
    events: Events;
    children: Children;
    values: Values;
};
