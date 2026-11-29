import type {PouilleuxGame} from "../../../../model/pouilleux.model.ts";
import type {PouilleuxVariant} from "../../../../services/pouilleux-save.service.ts";

// in a game against the computer, the computer plays the second seat
export const COMPUTER_SEAT = 1;

export const initialState = {
    // the hands and the pairs laid down, null until they are dealt
    game: null as PouilleuxGame | null,
    // one human against the computer, or only humans
    isSolo: true,
    // the name typed for each seat, null for a player named after their number
    playerNames: [] as (string | null)[],
    // the kind of game, under which it is saved
    variant: null as PouilleuxVariant | null,
    // the moves played since the deal: the first one starts saving the game
    moveCount: 0,
    // between humans, the hand of the player whose turn it is stays hidden until they show it, the device in their hands
    isHandShown: false,
    // a resumed game shows its cards where they are, without dealing them
    isRestored: false,
};

export type State = typeof initialState;
