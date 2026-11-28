import type {AudioService} from "../../../../services/audio.service.ts";
import type {ClockService} from "../../../../services/clock.service.ts";
import type {StopwatchService} from "../../../../services/stopwatch.service.ts";
import type {SpiderSaveService} from "../../../../services/spider-save.service.ts";
import type {SpiderWin} from "../../../../model/spider-records.model.ts";
import {Store} from "../../../../state/store.ts";
import {
    canDealRow,
    canMoveCards,
    canPickCards,
    type CardPosition,
    clickDestinationsOf,
    collectCompletedSequences,
    dealRow,
    dealSeededTable,
    findHints,
    hasCompletedSequence,
    isWon,
    type Move,
    moveCards,
    pickSolvableSeed,
    type SpiderVariant,
    type Table,
    withSavedPosition,
} from "../../../../model/spider.model.ts";
import {initialState, type State} from "./game.component.state.ts";
import {destinations} from "./game.component.selectors.ts";

export type GameDependencies = {
    audioService: AudioService,
    spiderSaveService: SpiderSaveService,
    clockService: ClockService,
    stopwatchService: StopwatchService,
};
// what the game tells the screen around it
export type GameListener = {
    // the game is kept, to be resumed
    gameSaved: () => void,
    gameEnded: () => void,
    // the won game, dated, to be ranked among the best ones
    gameWon: (win: SpiderWin) => void,
};

// A game of Spider solitaire: the moves of the player, the undo, the hints, the saved positions,
// and the game kept after each change with the time played
export class SpiderGameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: GameListener;

    constructor(deps: GameDependencies, listener: GameListener) {
        super(initialState);
        this.deps = deps;
        this.listener = listener;
    }

    private update(changes: Partial<State>) {
        return this.setState(state => ({...state, ...changes}));
    }

    // picking the deal is random; the time is measured from the first move, not from the deal
    deal(variant: SpiderVariant) {
        this.setState({...initialState, variant});
        this.tableDealt(dealSeededTable(variant, pickSolvableSeed(variant)));
    }

    tableDealt(table: Table) {
        this.update({table});
        this.deps.stopwatchService.reset();
        this.save();
    }

    resume(variant: SpiderVariant) {
        this.update({variant});
        const saved = this.deps.spiderSaveService.load(variant);
        if (saved === null) return;
        this.setState({...initialState, ...saved, variant});
        if (saved.moveCount > 0) this.deps.stopwatchService.start(saved.elapsedMs ?? 0);
        else this.deps.stopwatchService.reset();
    }

    // a click on a column where the selected cards can go moves them there; otherwise it picks the card
    cardClicked(position: CardPosition) {
        const state = this.getState();
        if (destinations(state).includes(position.column)) this.moveRequested({from: state.selected ?? position, to: position.column});
        else this.cardPicked(position);
    }

    private cardPicked(position: CardPosition) {
        const {table, selected} = this.getState();
        const isAlreadySelected = selected?.column === position.column && selected.index === position.index;
        const choices = canPickCards(table, position) ? clickDestinationsOf(table, position) : [];
        // cards that can only go to one column go there right away
        this.update({selected: !isAlreadySelected && choices.length > 1 ? position : null, hintIndex: null});
        if (choices.length === 1) this.moveRequested({from: position, to: choices[0]});
    }

    // a click on a column where the selected cards go moves them, a click elsewhere puts them down
    columnClicked(column: number) {
        const state = this.getState();
        const isDestination = destinations(state).includes(column);
        this.update({selected: isDestination ? state.selected : null, hintIndex: null});
        if (isDestination) this.moveRequested({from: state.selected ?? {column, index: 0}, to: column});
    }

    cardsDropped(move: Move) {
        this.moveRequested(move);
    }

    private moveRequested({from, to}: Move) {
        const {table} = this.update({selected: null});
        if (canMoveCards(table, from, to)) this.play(table => moveCards(table, from, to));
    }

    stockClicked() {
        const {table} = this.update({selected: null, hintIndex: null});
        if (canDealRow(table)) this.play(dealRow);
    }

    // the model returns a new table, the previous one is kept to be restored by an undo;
    // collecting a completed sequence is part of the move or the deal before it: an undo restores the table before both
    private play(next: (table: Table) => Table) {
        const state = this.setState(state => ({
            ...state,
            history: [...state.history, state.table],
            table: next(state.table),
            moveCount: state.moveCount + 1,
            selected: null,
            hintIndex: null,
        }));
        this.deps.audioService.playCardSlide();
        this.startOnFirstMove();
        if (hasCompletedSequence(state.table)) {
            const {table} = this.update({table: collectCompletedSequences(state.table)});
            if (isWon(table)) this.won();
        }
        this.save();
    }

    undo() {
        const {history, gameEnded} = this.update({selected: null, hintIndex: null});
        if (history.length === 0 || gameEnded) return;
        this.setState(state => ({
            ...state, table: state.history[state.history.length - 1], history: state.history.slice(0, -1), moveCount: state.moveCount + 1,
        }));
        this.deps.audioService.playCardSlide();
        this.save();
    }

    // each press shows the next hint: cards to move are selected, as if they had been clicked;
    // the press after the last hint hides it, the next one starts again with the first hint
    hint() {
        const {table, hintIndex} = this.getState();
        const hints = findHints(table);
        const next = hintIndex === null ? 0 : hintIndex + 1;
        const shown = next < hints.length ? next : null;
        const hint = shown === null ? null : hints[shown];
        this.update({hintIndex: shown, selected: hint?.kind === "move" ? hint.from : null});
    }

    // the positions saved by the player: save the current one (at this time), go back to one, delete one
    savePosition(savedAt: number) {
        const {gameEnded, positions, table, history, moveCount} = this.getState();
        if (!gameEnded) this.update({positions: withSavedPosition(positions, {table, history, moveCount, savedAt})});
        this.save();
    }

    // the position comes back with its undo history, so that the undo goes on from there;
    // going back counts as a move, as an undo does, and the position stays saved
    restorePosition(index: number) {
        const {gameEnded, positions, moveCount} = this.getState();
        if (gameEnded || index < 0 || index >= positions.length) return;
        const {table, history} = positions[index];
        this.update({table, history, moveCount: moveCount + 1, selected: null, hintIndex: null});
        this.deps.audioService.playCardSlide();
        this.startOnFirstMove();
        this.save();
    }

    deletePosition(index: number) {
        this.setState(state => ({...state, positions: state.positions.filter((_, i) => i !== index)}));
        this.save();
    }

    // the player leaves the game for the menu: the game is kept with the time played up to now,
    // which stops while the player is away
    leave() {
        this.deps.stopwatchService.pause();
        this.save();
    }

    // the application goes to the background: the game is kept with its time, it may never come back
    hidden() {
        this.save();
    }

    // the cheer goes with the sparks of a completed sequence, whole in its column just before it leaves for its place
    sequenceCelebrated() {
        this.deps.audioService.playCheer();
    }

    // the applause goes with the victory message, once the last sequence has reached its place
    victoryShown() {
        this.deps.audioService.playApplause();
    }

    // the time played so far, unknown for a game started before the time was measured
    private elapsedMs() {
        return this.getState().elapsedMs === null ? null : this.deps.stopwatchService.elapsedMs();
    }

    // the first move starts the clock
    private startOnFirstMove() {
        if (this.getState().moveCount === 1) this.deps.stopwatchService.start(0);
    }

    // the won game is dated when it is won, to be ranked among the best ones
    private won() {
        const elapsedMs = this.elapsedMs();
        this.deps.stopwatchService.pause();
        const {variant, moveCount} = this.getState();
        const win = {...variant, moveCount, elapsedMs, wonAt: this.deps.clockService.now()};
        this.update({gameEnded: true, win});
        this.listener.gameEnded();
        this.listener.gameWon(win);
    }

    // the game is saved after each change, so that closing the application loses nothing;
    // a won game cannot be resumed, and a game not started yet is not kept: the first save is at the first move
    // (or the first position saved), and a new game replaces the one of the same kind that could be resumed
    private save() {
        const {table, history, moveCount, positions, variant} = this.getState();
        const isStarted = moveCount > 0 || positions.length > 0;
        if (isWon(table) || !isStarted) {
            this.deps.spiderSaveService.clear(variant);
            return;
        }
        this.deps.spiderSaveService.save(variant, {table, history, moveCount, positions, elapsedMs: this.elapsedMs()});
        this.listener.gameSaved();
    }
}
