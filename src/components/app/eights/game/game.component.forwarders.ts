import type {EventForwarders} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import {isEight} from "../../../../model/eights.model.ts";

export const eventForwarders = {
    internal: [
        // a human lays a card that can be laid, naming a suit with an eight
        {
            from: "playRequested", to: "movePlayed",
            onCondition: ({values, payload}) => values.playableCards().includes(payload.card) && (payload.suit !== undefined) === isEight(payload.card),
            withPayload: ({payload}) => ({type: "play" as const, ...payload}),
        },
        {from: "drawRequested", to: "movePlayed", onCondition: ({values}) => values.canDraw(), withPayload: () => ({type: "draw" as const})},
        {from: "passRequested", to: "movePlayed", onCondition: ({values}) => values.canPass(), withPayload: () => ({type: "pass" as const})},
        {from: "movePlayed", to: "gameEnded", onCondition: ({values}) => values.hasGameEnded()},
    ],
} satisfies EventForwarders<Contract>;
