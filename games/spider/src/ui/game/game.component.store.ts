import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {ClockService} from "@cardgames/game-api/services/clock.service.ts";
import type {StopwatchService} from "@cardgames/game-api/services/stopwatch.service.ts";
import type {SpiderSaveService} from "../../domain/spider-save.service.ts";
import type {SpiderSolutionService} from "../../domain/spider-solution.service.ts";
import {playSolutionStep} from "../../domain/spider-solver.ts";
import {dailySeed, type WonGame} from "../../domain/spider-progress.model.ts";
import {Store, valuesOf} from "@cardgames/table-kit/state/store.ts";
import {
    canMoveCards,
    canPickCards,
    type CardPosition,
    clickDestinationsOf,
    collectCompletedSequences,
    dealRow,
    dealSeededTable,
    destinationsOf,
    findHints,
    type Move,
    moveCards,
    pickSolvableSeed,
    type SpiderDeal,
    type SpiderVariant,
    type Table,
    withSavedPosition,
} from "../../domain/spider.model.ts";
import type {GameListener} from "@cardgames/table-kit/game-screen.store.ts";
import {initialState, type State} from "./game.component.state.ts";
import {selectors} from "./game.component.selectors.ts";

export type GameDependencies = {
    audioService: AudioService,
    spiderSaveService: SpiderSaveService,
    clockService: ClockService,
    stopwatchService: StopwatchService,
    spiderSolutionService: SpiderSolutionService,
};
// what the game tells the screen around it: besides the saves and the end,
// the won game, dated, to be ranked among the best ones
export type SpiderGameListener = GameListener & {
    winRecorded: (win: WonGame) => void,
};

// A game of Spider solitaire: the moves of the player, the undo, the hints, the saved positions,
// and the game kept after each change with the time played; or, once the player gives up, the solution of the deal
export class SpiderGameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: SpiderGameListener;
    // counts the searches for a solution, so that the answer of a search for a game left since is ignored
    private searchCount = 0;

    constructor(deps: GameDependencies, listener: SpiderGameListener) {
        super(initialState);
        this.deps = deps;
        this.listener = listener;
    }

    values = () => valuesOf(selectors, this.getState());

    // picking the deal is random; a deal dealt again keeps its seed, and the daily challenge has the seed of its day;
    // the time is measured from the first move, not from the deal
    deal({suitCount, cardCount, daily, seed}: SpiderDeal) {
        const variant: SpiderVariant = daily === undefined ? {suitCount, cardCount} : {suitCount, cardCount, daily};
        const dealSeed = seed ?? (daily === undefined ? pickSolvableSeed({suitCount, cardCount}) : dailySeed({suitCount, cardCount}, daily));
        this.setState({...initialState, variant, seed: dealSeed});
        this.tableDealt(dealSeededTable(variant, dealSeed));
    }

    // the cards are on the table
    tableDealt(table: Table) {
        const dealt = this.update(state => {
            state.table = table;
        });
        this.deps.stopwatchService.reset();
        this.save(dealt);
    }

    // the saved game of these numbers of suits and cards goes on
    restore(variant: SpiderVariant) {
        this.update(state => {
            state.variant = variant;
        });
        const saved = this.deps.spiderSaveService.load(variant);
        if (saved === null) return;
        this.setState({...initialState, ...saved, variant});
        if (saved.moveCount > 0) this.deps.stopwatchService.start(saved.elapsedMs ?? 0);
        else this.deps.stopwatchService.reset();
    }

    // the won deal is dealt again
    replay() {
        if (this.values().canReplay) this.deal(this.values().replayDeal);
    }

    // a click on a column where the selected cards can go moves them there; otherwise it picks the card
    cardClicked(position: CardPosition) {
        const {selected, destinations} = this.values();
        if (destinations.includes(position.column)) this.moveRequested({from: selected ?? position, to: position.column});
        else this.cardPicked(position);
    }

    // a card that is not where the selected cards go: cards with a single destination go there right away,
    // cards with several are selected, and a selected card clicked again is put down
    private cardPicked(position: CardPosition) {
        if (this.values().isShowingSolution) return;
        const {table} = this.update(state => {
            const isAlreadySelected = state.selected?.column === position.column && state.selected.index === position.index;
            const hasSeveralDestinations = canPickCards(state.table, position) && clickDestinationsOf(state.table, position).length > 1;
            state.selected = !isAlreadySelected && hasSeveralDestinations ? position : null;
            state.hintIndex = null;
        });
        const choices = clickDestinationsOf(table, position);
        if (choices.length === 1) this.moveRequested({from: position, to: choices[0]});
    }

    // a click on a column where the selected cards go moves them, a click elsewhere puts them down
    columnClicked(column: number) {
        this.update(state => {
            if (state.selected !== null && !destinationsOf(state.table, state.selected).includes(column)) state.selected = null;
            state.hintIndex = null;
        });
        const {selected, destinations} = this.values();
        if (destinations.includes(column)) this.moveRequested({from: selected ?? {column, index: 0}, to: column});
    }

    cardsDropped(move: Move) {
        this.moveRequested(move);
    }

    private moveRequested({from, to}: Move) {
        if (this.values().isShowingSolution) return;
        const {table} = this.update(state => {
            state.selected = null;
        });
        if (canMoveCards(table, from, to)) this.play(table => moveCards(table, from, to));
    }

    stockClicked() {
        if (this.values().isShowingSolution) return;
        this.update(state => {
            state.selected = null;
            state.hintIndex = null;
        });
        if (this.values().canDealRow) this.play(dealRow);
    }

    // the model returns a new table, the previous one is kept to be restored by an undo
    private play(next: (table: Table) => Table) {
        const played = this.update(state => {
            state.history.push(state.table);
            state.table = next(state.table);
            state.moveCount++;
            state.selected = null;
            state.hintIndex = null;
        });
        if (valuesOf(selectors, played).hasCompletedSequence) this.collectSequences();
        this.deps.audioService.playCardSlide();
        this.startOnFirstMove(played.moveCount);
        this.save(played);
    }

    // collecting is part of the move or the deal before it: an undo restores the table before both
    private collectSequences() {
        const collected = this.update(state => {
            state.table = collectCompletedSequences(state.table);
        });
        if (valuesOf(selectors, collected).isWon) {
            if (collected.solution === null) this.won();
            else this.solutionEnded();
        }
        this.save(collected);
    }

    undo() {
        this.update(state => {
            state.selected = null;
            state.hintIndex = null;
        });
        if (!this.values().canUndo) return;
        const undone = this.update(state => {
            const previous = state.history.pop();
            if (previous === undefined) return;
            state.table = previous;
            state.moveCount++;
            state.usedUndo = true;
        });
        this.deps.audioService.playCardSlide();
        this.save(undone);
    }

    // each press shows the next hint: cards to move are selected, as if they had been clicked;
    // the press after the last hint hides it, the next one starts again with the first hint
    hint() {
        if (this.values().isShowingSolution) return;
        this.update(state => {
            const hints = findHints(state.table);
            const next = state.hintIndex === null ? 0 : state.hintIndex + 1;
            state.hintIndex = next < hints.length ? next : null;
            const hint = state.hintIndex === null ? null : hints[state.hintIndex];
            state.selected = hint?.kind === "move" ? hint.from : null;
            if (hint !== null) state.usedHint = true;
        });
    }

    // the positions saved by the player: save the current one (at this time), go back to one, delete one
    savePosition(savedAt: number) {
        const saved = this.update(state => {
            if (state.gameEnded || state.solution !== null) return;
            state.positions = withSavedPosition(state.positions, {
                table: state.table, history: [...state.history], moveCount: state.moveCount, savedAt,
            });
        });
        this.save(saved);
    }

    // the position comes back with its undo history, so that the undo goes on from there;
    // going back counts as a move, as an undo does, and the position stays saved
    restorePosition(index: number) {
        const {gameEnded, positions, solution} = this.getState();
        if (gameEnded || solution !== null || index < 0 || index >= positions.length) return;
        const restored = this.update(state => {
            const position = state.positions[index];
            state.table = position.table;
            state.history = [...position.history];
            state.moveCount++;
            state.usedUndo = true;
            state.selected = null;
            state.hintIndex = null;
        });
        this.deps.audioService.playCardSlide();
        this.startOnFirstMove(restored.moveCount);
        this.save(restored);
    }

    deletePosition(index: number) {
        const deleted = this.update(state => {
            state.positions.splice(index, 1);
        });
        this.save(deleted);
    }

    // the player leaves the game for the menu: the game is kept with the time played up to now,
    // which stops while the player is away
    leave() {
        this.deps.stopwatchService.pause();
        this.save(this.getState());
    }

    // the application goes to the background: the game is kept with its time, it may never come back
    hidden() {
        this.save(this.getState());
    }

    // the cheer goes with the sparks of a completed sequence, whole in its column just before it leaves for its place
    sequenceCelebrated() {
        this.deps.audioService.playCheer();
    }

    // the applause goes with the victory message, once the last sequence has reached its place
    victoryShown() {
        if (!this.values().isShowingSolution) this.deps.audioService.playApplause();
    }

    // the player gives up to see the solution: the game is lost, it is no longer kept, it enters neither the records
    // nor the achievements, and its time stops; the cards go back to the deal, and the solution is searched for
    showSolution() {
        const {seed, variant} = this.getState();
        if (!this.values().canShowSolution || seed === null) return;
        this.deps.stopwatchService.pause();
        this.update(state => {
            state.table = dealSeededTable(variant, seed);
            state.history = [];
            state.selected = null;
            state.hintIndex = null;
            state.positions = [];
            state.solution = {steps: null, played: 0};
        });
        this.deps.spiderSaveService.clear(variant);
        this.listener.gameEnded();
        const search = ++this.searchCount;
        void this.deps.spiderSolutionService.solve(variant, seed).then(steps => {
            if (search !== this.searchCount || this.getState().solution === null) return;
            this.update(state => {
                if (state.solution !== null) state.solution.steps = steps ?? [];
            });
        });
    }

    // the next step of the solution: a move or a deal, as the player would have played it
    nextSolutionStep() {
        const step = this.values().nextSolutionStep;
        if (step === null || !this.values().canPlayNextStep) return;
        const played = this.update(state => {
            state.history.push(state.table);
            state.table = playSolutionStep(state.table, step);
            if (state.solution !== null) state.solution.played++;
        });
        if (valuesOf(selectors, played).hasCompletedSequence) this.collectSequences();
        this.deps.audioService.playCardSlide();
    }

    // the step before, taken back
    previousSolutionStep() {
        if (!this.values().canTakeBackStep) return;
        this.update(state => {
            const previous = state.history.pop();
            if (previous === undefined || state.solution === null) return;
            state.table = previous;
            state.solution.played--;
        });
        this.deps.audioService.playCardSlide();
    }

    // the last step of the solution won the deal, for the player who gave up: nothing is recorded
    private solutionEnded() {
        this.update(state => {
            state.gameEnded = true;
        });
    }

    // the time played so far, unknown for a game started before the time was measured
    private elapsedMs(state: State) {
        return valuesOf(selectors, state).isTimed ? this.deps.stopwatchService.elapsedMs() : null;
    }

    // the first move starts the clock
    private startOnFirstMove(moveCount: number) {
        if (moveCount === 1) this.deps.stopwatchService.start(0);
    }

    // the won game is dated when it is won, to be ranked among the best ones
    won() {
        const before = this.getState();
        this.update(state => {
            state.gameEnded = true;
        });
        this.listener.gameEnded();
        const time = this.elapsedMs(before);
        this.deps.stopwatchService.pause();
        const {variant: {daily, ...variant}, moveCount, usedUndo, usedHint} = before;
        const win: WonGame = {
            ...variant, ...(daily === undefined ? {} : {daily}),
            moveCount, elapsedMs: time, wonAt: this.deps.clockService.now(), usedUndo, usedHint,
        };
        this.recordWin(win);
    }

    // the won game is kept with the game, and given to the records
    recordWin(win: WonGame) {
        this.update(state => {
            state.win = win;
        });
        this.listener.winRecorded(win);
    }

    // the game is saved after each change, so that closing the application loses nothing;
    // a won game cannot be resumed, and a game not started yet is not kept: the first save is at the first move
    // (or the first position saved), and a new game replaces the one of the same kind that could be resumed
    private save(state: State) {
        const values = valuesOf(selectors, state);
        // a game given up to see its solution is lost, it is not kept
        if (values.isShowingSolution) return;
        // a completed sequence is collected right after, and that saves the game:
        // saving it here too could write it back after a won game was cleared
        if (values.hasCompletedSequence) return;
        const game = {...values.savedGame, elapsedMs: this.elapsedMs(state)};
        const isStarted = game.moveCount > 0 || game.positions.length > 0;
        if (values.isWon || !isStarted) this.deps.spiderSaveService.clear(values.variant);
        else {
            this.deps.spiderSaveService.save(values.variant, game);
            this.listener.gameSaved();
        }
    }
}
