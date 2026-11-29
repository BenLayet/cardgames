import type {EventsContract} from "@softer-components/types";

import type {Values} from "./setup.component.selectors.ts";
import type {ChoiceId} from "../../../model/games.model.ts";

export const uiEvents = [
    "startGameRequested",
    "backRequested",
    "setCardCountRequested",
    "setSuitCountRequested",
    "renamePlayerRequested",
    "setPlayersRequested",
    "setChoiceRequested",
] as const;
export const allEvents = [
    ...uiEvents,
] as const;
export type Events = EventsContract<
    typeof allEvents, { setCardCountRequested: number, setSuitCountRequested: number, setPlayersRequested: number, renamePlayerRequested: { index: number, name: string }, setChoiceRequested: { id: ChoiceId, value: number } }, typeof uiEvents
>;

export type Contract = {
    events: Events;
    values: Values;
};
