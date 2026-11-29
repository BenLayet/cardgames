import {Store, valuesOf} from "../state/store.ts";
import {type GameDefinition, type GameId, isCardCountAvailable, isSuitCountAvailable, resizedSeats, type SeatKind, soloSeats, type ChoiceId} from "@cardgames/game-api/games.model.ts";
import type {SettingsService} from "@cardgames/game-api/services/settings.service.ts";
import {availableCardCount, availableSuitCount, createInitialState, MAX_NAME_LENGTH, type State} from "./setup.component.state.ts";
import {selectors} from "./setup.component.selectors.ts";

export type SetupDependencies = {
    settingsService: SettingsService,
};

// The choices of a game on its setup screen, remembered for the next time.
// The same setup screen serves every game: the game definition says what can be chosen.
export class SetupStore extends Store<State> {
    private readonly deps: SetupDependencies;

    constructor(game: GameDefinition, deps: SetupDependencies) {
        super(createInitialState(game, deps.settingsService.load()));
        this.deps = deps;
    }

    // what the setup screen shows, and what the game reads from it
    values = () => valuesOf(selectors, this.getState());

    // the seats of the other games are kept
    private saveSeats(gameId: GameId, seats: SeatKind[]) {
        const {settingsService} = this.deps;
        settingsService.save({seats: {...settingsService.load().seats, [gameId]: seats}});
    }

    // the card counts of the other games are kept
    private saveCardCount() {
        const {game, cardCount} = this.getState();
        const {settingsService} = this.deps;
        settingsService.save({cardCounts: {...settingsService.load().cardCounts, [game.id]: cardCount}});
    }

    setCardCount(cardCount: number) {
        this.update(state => {
            if (!isCardCountAvailable(state.game, cardCount, state.seats.length)) return;
            state.cardCount = cardCount;
            state.suitCount = availableSuitCount(state.game, cardCount, state.suitCount);
        });
        this.saveCardCount();
    }

    // a number of suits that the number of cards does not allow is not kept
    setSuitCount(suitCount: number) {
        const state = this.update(state => {
            if (!isSuitCountAvailable(state.game, state.cardCount, suitCount)) return;
            state.suitCount = suitCount;
        });
        this.deps.settingsService.save({suitCount: state.suitCount});
    }

    // one human (against the computer when the game has it), or 2 humans or more:
    // the number of cards follows when it is too small for them
    setPlayers(humanCount: number) {
        const {game, seats} = this.update(state => {
            if (!state.game.soloOrHumans || humanCount < 1 || humanCount > state.game.maxPlayers) return;
            state.seats = soloSeats(humanCount, state.game.computerOpponents);
            state.cardCount = availableCardCount(state.game, state.cardCount, state.seats.length);
        });
        this.saveSeats(game.id, seats);
        this.saveCardCount();
    }

    // a game of mixed seats: the number of players, the seats kept being who they were
    setSeatCount(playerCount: number) {
        const {game, seats} = this.update(state => {
            if (!state.game.mixedSeats || playerCount < state.game.minPlayers || playerCount > state.game.maxPlayers) return;
            state.seats = resizedSeats(state.seats, playerCount);
            state.cardCount = availableCardCount(state.game, state.cardCount, state.seats.length);
        });
        this.saveSeats(game.id, seats);
    }

    // a seat other than the first one goes from a human to the computer, and back
    toggleSeat(index: number) {
        const {game, seats} = this.update(state => {
            if (!state.game.mixedSeats || !state.game.computerOpponents || index < 1 || index >= state.seats.length) return;
            state.seats[index] = state.seats[index] === "human" ? "computer" : "human";
        });
        this.saveSeats(game.id, seats);
    }

    // the choices of the other games are kept
    setChoice(id: ChoiceId, value: number) {
        const {game, choices} = this.update(state => {
            if (!state.game.choices?.some(choice => choice.id === id && choice.options.includes(value))) return;
            state.choices[id] = value;
        });
        const {settingsService} = this.deps;
        settingsService.save({choices: {...settingsService.load().choices, [game.id]: choices}});
    }

    // the names of the seats that this game does not show are kept
    renamePlayer(index: number, name: string) {
        this.update(state => {
            if (index < 0 || index >= state.game.maxPlayers) return;
            while (state.playerNames.length < index) state.playerNames.push("");
            state.playerNames[index] = name.slice(0, MAX_NAME_LENGTH);
        });
        const {settingsService} = this.deps;
        const playerNames = [...settingsService.load().playerNames];
        while (playerNames.length < index) playerNames.push("");
        playerNames[index] = name.slice(0, MAX_NAME_LENGTH);
        settingsService.save({playerNames});
    }
}
