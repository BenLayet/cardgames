import type {EventForwarders} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import type {MemoryMove} from "../../../../model/memory.model.ts";

const HIDE: MemoryMove = {type: "hide"};

export const eventForwarders = {
    internal: [
        // a tap turns a card over, or turns back the two cards that do not match; any other tap does nothing
        {
            from: "placeClicked", to: "movePlayed",
            onCondition: ({values, payload}) => (values.clickMoves().at(payload) ?? null) !== null,
            withPayload: ({values, payload}) => values.clickMoves().at(payload) ?? HIDE,
        },
        // without a tap, the two cards that do not match are turned back on their own
        {
            from: "hideTimedOut", to: "movePlayed",
            onCondition: ({values, payload}) => values.isWaitingToHide() && payload === values.moveCount(),
            withPayload: () => HIDE,
        },
        {from: "movePlayed", to: "gameEnded", onCondition: ({values}) => values.hasGameEnded()},
        {from: "replayRequested", to: "dealRequested", withPayload: ({values}) => ({cardCount: values.variant()?.cardCount ?? 0, playerNames: values.playerNames(), seed: values.seed()})},
    ],
} satisfies EventForwarders<Contract>;
