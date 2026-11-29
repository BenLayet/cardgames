import type {EventForwarders} from "@softer-components/types";

import type {Contract} from "./spider.component.contract";
import {sameVariant} from "../../../model/spider.model.ts";

export const eventForwarders = {
    children: {
        game: {
            commands: [
                {
                    from: "startGameRequested",
                    to: "dealRequested",
                    withPayload: ({values}) => values.variant(),
                },
                {
                    from: "resumeRequested",
                    to: "restoreRequested",
                    withPayload: ({values}) => values.variant(),
                },
                {from: "goHomeRequested", to: "gameLeft"},
                // the daily challenge of the day is resumed when it was started, dealt otherwise
                {
                    from: "dailyChallengeStarted",
                    to: "restoreRequested",
                    onCondition: ({values, payload}) => values.savedVariants().some(saved => sameVariant(saved, {...values.variant(), daily: payload})),
                    withPayload: ({values, payload}) => ({...values.variant(), daily: payload}),
                },
                {
                    from: "dailyChallengeStarted",
                    to: "dealRequested",
                    onCondition: ({values, payload}) => !values.savedVariants().some(saved => sameVariant(saved, {...values.variant(), daily: payload})),
                    withPayload: ({values, payload}) => ({...values.variant(), daily: payload}),
                },
            ],
            listeners: [
                {from: "playAgainRequested", to: "startGameRequested"},
                {from: "menuRequested", to: "goHomeRequested"},
                {from: "gameSaved", to: "gameSaved"},
                {from: "gameEnded", to: "gameFinished"},
                {from: "winRecorded", to: "winRecorded"},
            ]
        },
        setup: {
            listeners: [
                {from: "startGameRequested", to: "startGameRequested"},
                {from: "backRequested", to: "homeRequested"},
            ]
        }
    },
} satisfies EventForwarders<Contract>;
