import type {EventsContract} from "@softer-components/types";

import type {GameContract} from "./game";
import type {SetupContract} from "../setup";
import type {Day, WonGame} from "../../../model/spider-progress.model.ts";
import type {Values} from "./spider.component.selectors";

export const uiEvents = ["goHomeRequested", "resumeRequested", "recordsCleared", "dailyChallengeRequested"] as const;
export const allEvents = [
    ...uiEvents,
    "startGameRequested",
    "homeRequested",
    "gameSaved",
    "gameFinished",
    "winRecorded",
    // the daily challenge of this day is played: resumed, or dealt
    "dailyChallengeStarted",
] as const;
export type Events = EventsContract<
    typeof allEvents, { winRecorded: WonGame, dailyChallengeStarted: Day }, typeof uiEvents
>;

export type Children = {
    game: GameContract,
    setup: SetupContract,
};

export type Contract = {
    events: Events;
    children: Children;
    values: Values;
};
