import {Store} from "../../../state/store.ts";
import type {GameDefinition} from "../../../model/games.model.ts";
import type {SettingsService} from "../../../services/settings.service.ts";
import {
    createSetupState,
    type SetupState,
    setupView,
    withCardCount,
    withHumanCount,
    withPlayerName,
    withRenamedPlayer,
    withSuitCount,
} from "./setup.component.state.ts";

export type SetupDependencies = {
    settingsService: SettingsService,
};

// The choices of a game on its setup screen, remembered for the next time
export class SetupStore extends Store<SetupState> {
    private readonly deps: SetupDependencies;

    constructor(game: GameDefinition, deps: SetupDependencies) {
        super(createSetupState(game, deps.settingsService.load()));
        this.deps = deps;
    }

    view = () => setupView(this.getState());

    // the card counts of the other games are kept
    private saveCardCount() {
        const {game, cardCount} = this.getState();
        const {settingsService} = this.deps;
        settingsService.save({cardCounts: {...settingsService.load().cardCounts, [game.id]: cardCount}});
    }

    setCardCount(cardCount: number) {
        this.setState(state => withCardCount(state, cardCount));
        this.saveCardCount();
    }

    // a number of suits that the number of cards does not allow is not kept
    setSuitCount(suitCount: number) {
        const state = this.setState(state => withSuitCount(state, suitCount));
        this.deps.settingsService.save({suitCount: state.suitCount});
    }

    // the seats of the other games are kept; the number of cards may have changed with the players
    setPlayers(humanCount: number) {
        const {game, seats} = this.setState(state => withHumanCount(state, humanCount));
        const {settingsService} = this.deps;
        settingsService.save({seats: {...settingsService.load().seats, [game.id]: seats}});
        this.saveCardCount();
    }

    // the names of the seats that this game does not show are kept
    renamePlayer(index: number, name: string) {
        this.setState(state => withRenamedPlayer(state, index, name));
        const {settingsService} = this.deps;
        settingsService.save({playerNames: withPlayerName(settingsService.load().playerNames, index, name)});
    }
}
