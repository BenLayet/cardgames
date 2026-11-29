import type {EightsGame} from "../../../../model/eights.model.ts";
import type {EightsVariant} from "../../../../services/eights-save.service.ts";

// in a game against the computer, the computer plays the second seat
export const COMPUTER_SEAT = 1;

export const initialState = {
    // the hands, the stock and the discard pile, null until they are dealt
    game: null as EightsGame | null,
    // one human against the computer, or only humans
    isSolo: true,
    // the name typed for each seat, null for a player named after their number
    playerNames: [] as (string | null)[],
    // the kind of game, under which it is saved
    variant: null as EightsVariant | null,
    // the moves played since the deal: the first one starts saving the game
    moveCount: 0,
    // between humans, the hand of the player whose turn it is stays hidden until they show it, the device in their hands
    isHandShown: false,
    // the last move, and who played it, to say it on the status line
    lastMove: null as { seat: number, type: "play" | "draw" | "pass", suit?: string } | null,
    // a resumed game shows its cards where they are, without dealing them
    isRestored: false,
};

export type State = typeof initialState;
