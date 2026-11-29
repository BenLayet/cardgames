import type {EventsContract} from "@softer-components/types";

import type {Values} from "./game.component.selectors.ts";
import type {Card, Suit} from "../../../../model/deck.model.ts";
import type {EightsMove} from "../../../../model/eights.model.ts";
import type {SavedEightsGame} from "../../../../services/eights-save.service.ts";

// the players: one human against the computer, which plays the second seat, or 2 to 6 humans,
// with the names typed on the setup screen (null for a player named after their number)
export type EightsPlayers = { isSolo: boolean, playerNames: (string | null)[] };

// what the player does: lay a card (naming a suit with an eight), draw, pass; between humans, the next player
// shows their hand once the device is in their hands; the end of a game: a new game, or the menu of the game
export const uiEvents = ["playRequested", "drawRequested", "passRequested", "handShown", "playAgainRequested", "menuRequested"] as const;
export const allEvents = [
    ...uiEvents,
    "dealRequested",
    "dealCompleted",
    "restoreRequested",
    "gameRestored",
    // a move of the rules, applied by applyMove (eights.model.ts): plain data, ready to be sent to other players
    "movePlayed",
    // the computer plays once it has waited a little, after the move given by its number
    "computerTurnStarted",
    "gameEnded",
    // the game is kept, to be resumed: after each move
    "gameSaved",
] as const;
export type Events = EventsContract<
    typeof allEvents, {
        playRequested: { card: Card, suit?: Suit },
        dealRequested: EightsPlayers,
        dealCompleted: number,
        restoreRequested: EightsPlayers,
        gameRestored: SavedEightsGame,
        movePlayed: EightsMove,
        computerTurnStarted: number,
    }, typeof uiEvents
>;

export type Contract = {
    events: Events;
    values: Values;
};
