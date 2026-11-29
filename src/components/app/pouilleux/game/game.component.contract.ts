import type {EventsContract} from "@softer-components/types";

import type {Values} from "./game.component.selectors.ts";
import type {PouilleuxMove} from "../../../../model/pouilleux.model.ts";
import type {SavedPouilleuxGame} from "../../../../services/pouilleux-save.service.ts";

// the players: one human against the computer, which plays the second seat, or 2 to 6 humans,
// with the names typed on the setup screen (null for a player named after their number)
export type PouilleuxPlayers = { isSolo: boolean, playerNames: (string | null)[] };

// what the player does: draw the card at a place of the next player's hand; between humans, the next player
// shows their hand once the device is in their hands; the end of a game: a new game, or the menu of the game
export const uiEvents = ["drawRequested", "handShown", "playAgainRequested", "menuRequested"] as const;
export const allEvents = [
    ...uiEvents,
    "dealRequested",
    "dealCompleted",
    "restoreRequested",
    "gameRestored",
    // a move of the rules, applied by applyMove (pouilleux.model.ts): plain data, ready to be sent to other players
    "movePlayed",
    // the computer plays once it has waited a little, after the move given by its number
    "computerTurnStarted",
    "gameEnded",
    // the game is kept, to be resumed: after each move
    "gameSaved",
] as const;
export type Events = EventsContract<
    typeof allEvents, {
        drawRequested: number,
        dealRequested: PouilleuxPlayers,
        dealCompleted: number,
        restoreRequested: PouilleuxPlayers,
        gameRestored: SavedPouilleuxGame,
        movePlayed: PouilleuxMove,
        computerTurnStarted: number,
    }, typeof uiEvents
>;

export type Contract = {
    events: Events;
    values: Values;
};
