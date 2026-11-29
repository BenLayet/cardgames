import type {EventsContract} from "@softer-components/types";

import type {Values} from "./game.component.selectors.ts";
import type {MemoryMove} from "../../../../model/memory.model.ts";
import type {SavedMemoryGame} from "../../../../services/memory-save.service.ts";

// the players: the name typed for each seat on the setup screen, null for a player named after their number;
// a single seat is a player alone, who counts their attempts
export type MemoryPlayers = { cardCount: number, playerNames: (string | null)[] };

// a tap on a place of the grid; the end of a game: a new grid, the same grid again, or the menu of the game
export const uiEvents = ["placeClicked", "playAgainRequested", "replayRequested", "menuRequested"] as const;
export const allEvents = [
    ...uiEvents,
    // seed: to deal a grid already played again; without it, a new grid is dealt
    "dealRequested",
    "dealCompleted",
    "restoreRequested",
    "gameRestored",
    // a move of the rules, applied by applyMove (memory.model.ts): plain data, ready to be sent to other players
    "movePlayed",
    // nobody tapped since two cards that do not match were shown, after the move given by its number: they are turned back
    "hideTimedOut",
    "gameEnded",
    // the game is kept, to be resumed: after each move
    "gameSaved",
] as const;
export type Events = EventsContract<
    typeof allEvents, {
        placeClicked: number,
        dealRequested: MemoryPlayers & { seed?: number },
        dealCompleted: number,
        restoreRequested: MemoryPlayers,
        gameRestored: SavedMemoryGame,
        movePlayed: MemoryMove,
        hideTimedOut: number,
    }, typeof uiEvents
>;

export type Contract = {
    events: Events;
    values: Values;
};
