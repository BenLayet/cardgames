import type {PouilleuxGame} from "../../../../model/pouilleux.model.ts";
import type {Card} from "../../../../model/deck.model.ts";
import type {SeatKind} from "../../../../model/games.model.ts";
import type {PouilleuxVariant} from "../../../../services/pouilleux-save.service.ts";

export const initialState = {
    // the hands and the pairs laid down, null until they are dealt
    game: null as PouilleuxGame | null,
    // who plays each seat
    seats: [] as SeatKind[],
    // the name typed for each seat, null for a computer and for a player named after their number
    playerNames: [] as (string | null)[],
    // the kind of game, under which it is saved
    variant: null as PouilleuxVariant | null,
    // the moves played since the deal: the first one starts saving the game
    moveCount: 0,
    // between humans, the hand of the player whose turn it is stays hidden until they show it, the device in their hands
    isHandShown: false,
    // a resumed game shows its cards where they are, without dealing them
    isRestored: false,
    // the card of the hand touched first, waiting for the one that makes a pair with it
    selected: null as Card | null,
    // the last two cards touched did not make a pair
    isNotAPair: false,
};

export type State = typeof initialState;
