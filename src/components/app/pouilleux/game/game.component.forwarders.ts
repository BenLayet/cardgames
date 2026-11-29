import type {EventForwarders} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import {isPair} from "../../../../model/pouilleux.model.ts";

export const eventForwarders = {
    internal: [
        // a human draws a card of the hand of the next player
        {
            from: "drawRequested", to: "movePlayed",
            onCondition: ({values, payload}) => {
                const from = values.target();
                return values.canDraw() && from !== null && payload >= 0 && payload < (values.handCounts()[from] ?? 0);
            },
            withPayload: ({payload}) => ({type: "draw" as const, index: payload}),
        },
        // a human lays down two cards of their hand that make a pair
        {
            from: "pairRequested", to: "movePlayed",
            onCondition: ({values, payload: [a, b]}) => values.canLayPairs() && values.hand().includes(a) && values.hand().includes(b) && isPair(a, b),
            withPayload: ({values, payload}) => ({type: "pair" as const, seat: values.viewer(), cards: payload}),
        },
        {from: "endTurnRequested", to: "movePlayed", onCondition: ({values}) => values.canEndTurn(), withPayload: () => ({type: "endTurn" as const})},
        {from: "movePlayed", to: "gameEnded", onCondition: ({values}) => values.hasGameEnded()},
    ],
} satisfies EventForwarders<Contract>;
