import type {EventForwarders} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";

export const eventForwarders = {
    internal: [
        // a human draws a card of the hand of the next player
        {
            from: "drawRequested", to: "movePlayed",
            onCondition: ({values, payload}) => {
                const from = values.target();
                return values.canHumanPlay() && from !== null && payload >= 0 && payload < (values.handCounts()[from] ?? 0);
            },
            withPayload: ({payload}) => ({type: "draw" as const, index: payload}),
        },
        {from: "movePlayed", to: "gameEnded", onCondition: ({values}) => values.hasGameEnded()},
    ],
} satisfies EventForwarders<Contract>;
