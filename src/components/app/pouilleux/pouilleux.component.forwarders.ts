import type {EventForwarders} from "@softer-components/types";

import type {Contract} from "./pouilleux.component.contract";

export const eventForwarders = {
    children: {
        game: {
            commands: [
                {from: "startGameRequested", to: "dealRequested", withPayload: ({values}) => ({seats: values.seats(), playerNames: values.playerNames()})},
                {from: "resumeRequested", to: "restoreRequested", withPayload: ({values}) => ({seats: values.seats(), playerNames: values.playerNames()})},
            ],
            listeners: [
                {from: "playAgainRequested", to: "startGameRequested"},
                {from: "menuRequested", to: "goHomeRequested"},
                {from: "gameSaved", to: "gameSaved"},
                {from: "gameEnded", to: "gameFinished"},
            ],
        },
        setup: {
            listeners: [
                {from: "startGameRequested", to: "startGameRequested"},
                {from: "backRequested", to: "homeRequested"},
            ],
        },
    },
} satisfies EventForwarders<Contract>;
