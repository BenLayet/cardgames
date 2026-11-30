import {beforeEach, describe, expect, it, vi} from "vitest";

import {SpiderGameStore} from "./game.component.store.ts";
import type {Card} from "@cardgames/game-api/deck.model.ts";
import type {SpiderCard, Table} from "../../domain/spider.model.ts";
import {fakeAudioService, fakeClockService, fakeStopwatchService} from "@cardgames/table-kit/test/fakes.ts";
import {fakeSpiderSaveService, fakeSpiderSolutionService} from "../../test/fakes.ts";
import {dealSeededTable} from "../../domain/spider.model.ts";
import {SOLVABLE_DEAL_SEEDS} from "../../domain/spider-deals.ts";

// the columns of the game with 104 cards
const COLUMN_COUNT = 10;
// the choices of the games dealt by the tests
const ONE_SUIT = {suitCount: 1, cardCount: 104};

let audioService: ReturnType<typeof fakeAudioService>;
let spiderSaveService: ReturnType<typeof fakeSpiderSaveService>;
const clockService = fakeClockService();
let stopwatchService: ReturnType<typeof fakeStopwatchService>;
let spiderSolutionService: ReturnType<typeof fakeSpiderSolutionService>;
let store: SpiderGameStore;
const listener = {gameSaved: vi.fn(), gameEnded: vi.fn(), winRecorded: vi.fn()};

beforeEach(() => {
    audioService = fakeAudioService();
    spiderSaveService = fakeSpiderSaveService();
    stopwatchService = fakeStopwatchService();
    spiderSolutionService = fakeSpiderSolutionService();
    store = new SpiderGameStore({audioService, spiderSaveService, clockService, stopwatchService, spiderSolutionService}, listener);
});

const values = () => store.values();
const column = (index: number) => values().columns[index].map(c => (c.faceUp ? "" : "_") + c.card);

let nextId = 0;
// "5H" is face up, "_5H" face down
const cards = (...codes: string[]): SpiderCard[] => codes.map(code => ({
    id: nextId++,
    card: code.replace("_", "") as Card,
    faceUp: !code.startsWith("_"),
}));
// the columns left empty, after the two first ones
const NO_OTHER_CARDS: SpiderCard[][] = Array.from({length: COLUMN_COUNT - 2}, () => []);
const SEQUENCE_WITHOUT_ACE = "KQJT98765432".split("").map(rank => `${rank}S`);
// the given columns, the other ones hold a king so that a row can be dealt
const deal = (columns: SpiderCard[][], {stock = [] as SpiderCard[], completed = [] as Table["completed"]} = {}) =>
    store.tableDealt({
        columns: Array.from({length: COLUMN_COUNT}, (_, i) => columns[i] ?? cards("KD")),
        stock,
        completed,
    });

describe("spider game", () => {
    it("deals 104 cards of the chosen suits", () => {
        store.deal({suitCount: 2, cardCount: 104});

        const dealt = [...values().columns.flat(), ...values().table.stock];
        expect(dealt).toHaveLength(104);
        expect(new Set(dealt.map(c => c.card.charAt(1)))).toEqual(new Set(["S", "H"]));
        expect(values().stockRowCount).toBe(5);
    });

    it("moves the cards dropped on a column that accepts them", () => {
        deal([cards("_4D", "8S", "7S"), cards("9H")]);

        store.cardsDropped({from: {column: 0, index: 1}, to: 1});

        expect(column(0)).toEqual(["4D"]);
        expect(column(1)).toEqual(["9H", "8S", "7S"]);
        expect(values().moveCount).toBe(1);
        expect(audioService.playCardSlide).toHaveBeenCalled();
    });

    it("ignores a drop on a column that does not accept the cards", () => {
        deal([cards("7S"), cards("9H")]);

        store.cardsDropped({from: {column: 0, index: 0}, to: 1});

        expect(column(0)).toEqual(["7S"]);
        expect(values().moveCount).toBe(0);
    });

    it("moves a clicked card right away when it can only go to one column", () => {
        deal([cards("_4D", "8S"), cards("9H")]);

        store.cardClicked({column: 0, index: 1});

        expect(column(1)).toEqual(["9H", "8S"]);
        expect(column(0)).toEqual(["4D"]);
        expect(values().selected).toBeNull();
    });

    it("moves a clicked card right away onto the only card of its suit that can take it", () => {
        deal([cards("8S"), cards("9H"), cards("9S")]);

        store.cardClicked({column: 0, index: 0});

        expect(column(2)).toEqual(["9S", "8S"]);
        expect(values().selected).toBeNull();
    });

    it("shows the columns where a clicked card can go, and moves it to the one clicked next", () => {
        deal([cards("8S"), cards("9H"), cards("9D")]);

        store.cardClicked({column: 0, index: 0});
        expect(values().selected).toEqual({column: 0, index: 0});
        expect(values().destinations).toEqual([1, 2]);

        store.cardClicked({column: 2, index: 0});
        expect(column(2)).toEqual(["9D", "8S"]);
        expect(values().destinations).toEqual([]);
    });

    it("offers every column where the selected card can go, the empty ones too, and moves it to a clicked empty column", () => {
        deal([cards("8S"), cards("9H"), [], cards("9D")]);

        store.cardClicked({column: 0, index: 0});
        expect(values().destinations).toEqual([1, 2, 3]);

        store.columnClicked(2);
        expect(column(2)).toEqual(["8S"]);
        expect(values().selected).toBeNull();
    });

    it("moves a clicked card to the leftmost empty column when only empty columns can take it", () => {
        deal([cards("_4D", "8S"), [], []]);

        store.cardClicked({column: 0, index: 1});

        expect(column(1)).toEqual(["8S"]);
        expect(column(2)).toEqual([]);
    });

    it("still moves dropped cards to any empty column", () => {
        deal([cards("8S"), cards("9H"), [], []]);

        store.cardsDropped({from: {column: 0, index: 0}, to: 3});

        expect(column(3)).toEqual(["8S"]);
    });

    it("unselects on a click elsewhere or on the same card again", () => {
        deal([cards("8S"), cards("9H"), cards("9D"), cards("JC")]);

        store.cardClicked({column: 0, index: 0});
        store.columnClicked(3);
        expect(values().selected).toBeNull();
        expect(column(3)).toEqual(["JC"]);

        store.cardClicked({column: 0, index: 0});
        store.cardClicked({column: 0, index: 0});
        expect(values().selected).toBeNull();
    });

    it("selects another card clicked while cards are selected", () => {
        deal([cards("8S"), cards("9H"), cards("9D"), cards("8C")]);

        store.cardClicked({column: 0, index: 0});
        store.cardClicked({column: 3, index: 0});

        expect(values().selected).toEqual({column: 3, index: 0});
    });

    it("does nothing when a card that cannot be moved is clicked", () => {
        deal([cards("_KS", "9H", "8S"), cards("TS")]);

        store.cardClicked({column: 0, index: 1});

        expect(values().selected).toBeNull();
        expect(values().moveCount).toBe(0);
    });

    it("selects the cards of the next hint at each press, hides the hint after the last one, and forgets it after a move", () => {
        deal([cards("_2C", "8S"), cards("9H"), cards("9S"), cards("_4C", "5D"), cards("6C")]);

        store.hint();
        expect(values().hint).toEqual({kind: "move", from: {column: 0, index: 1}});
        expect(values().selected).toEqual({column: 0, index: 1});
        expect(values().destinations).toEqual([1, 2]);
        store.hint();
        expect(values().selected).toEqual({column: 3, index: 1});
        expect(values().destinations).toEqual([4]);
        store.hint();
        expect(values().hint).toBeNull();
        expect(values().selected).toBeNull();
        store.hint();
        expect(values().selected).toEqual({column: 0, index: 1});

        store.columnClicked(2);
        expect(values().columns[2].map(card => card.card)).toEqual(["9S", "8S"]);
        expect(values().hint).toBeNull();
        expect(values().selected).toBeNull();
    });

    it("hides a single hint when the button is pressed again", () => {
        deal([cards("_2C", "8S"), cards("9H")]);

        store.hint();
        expect(values().hint).toEqual({kind: "move", from: {column: 0, index: 1}});
        store.hint();
        expect(values().hint).toBeNull();
        expect(values().selected).toBeNull();
        store.hint();
        expect(values().hint).toEqual({kind: "move", from: {column: 0, index: 1}});
    });

    it("deals a row from the stock only when no column is empty", () => {
        const stock = cards(...Array.from({length: COLUMN_COUNT}, () => "_5C"));
        deal([[], cards("KH", "QD")], {stock});

        store.stockClicked();
        expect(values().stockRowCount).toBe(1);
        expect(values().isDealBlocked).toBe(true);

        store.cardsDropped({from: {column: 1, index: 1}, to: 0});
        store.stockClicked();
        expect(values().stockRowCount).toBe(0);
        expect(column(0)).toEqual(["QD", "5C"]);
    });

    it("removes a completed sequence and wins with the eighth one", () => {
        const completed = Array<Table["completed"][number]>(7).fill("S");
        deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});

        store.cardsDropped({from: {column: 1, index: 0}, to: 0});

        expect(column(0)).toEqual([]);
        expect(values().completed).toHaveLength(8);
        expect(values().hasGameEnded).toBe(true);
        // the applause waits for the victory message
        expect(audioService.playApplause).not.toHaveBeenCalled();

        store.victoryShown();
        expect(audioService.playApplause).toHaveBeenCalled();
    });

    it("cheers a completed sequence with its sparks, not with the move that completed it", () => {
        deal([cards("_4D", ...SEQUENCE_WITHOUT_ACE), cards("AS")]);
        store.cardsDropped({from: {column: 1, index: 0}, to: 0});
        expect(audioService.playCheer).not.toHaveBeenCalled();

        store.sequenceCelebrated();

        expect(audioService.playCheer).toHaveBeenCalledOnce();
    });

    it("undoes the last move, including the card turned over and the sequence removed", () => {
        deal([cards("_4D", ...SEQUENCE_WITHOUT_ACE), cards("AS")]);
        store.cardsDropped({from: {column: 1, index: 0}, to: 0});
        expect(column(0)).toEqual(["4D"]);

        store.undo();

        expect(column(0)).toEqual(["_4D", ...SEQUENCE_WITHOUT_ACE]);
        expect(column(1)).toEqual(["AS"]);
        expect(values().completed).toEqual([]);
        expect(values().canUndo).toBe(false);
    });


    it("saves the game after each move, with what the undo needs", () => {
        deal([cards("_4D", "8S"), cards("9H")]);

        store.cardsDropped({from: {column: 0, index: 1}, to: 1});

        const saved = spiderSaveService.load(ONE_SUIT);
        expect(saved?.moveCount).toBe(1);
        expect(saved?.table.columns[1].map(c => c.card)).toEqual(["9H", "8S"]);
        expect(saved?.history).toHaveLength(1);
    });

    it("does not keep a game before its first move, and a new game replaces the one to resume", () => {
        deal([cards("8S"), cards("9H")]);
        store.cardsDropped({from: {column: 0, index: 0}, to: 1});
        expect(spiderSaveService.load(ONE_SUIT)).not.toBeNull();

        store.deal(ONE_SUIT);

        expect(spiderSaveService.load(ONE_SUIT)).toBeNull();
        expect(spiderSaveService.savedVariants()).toEqual([]);
    });

    it("saves every move for the undo, however long the game", () => {
        deal([cards("8S"), cards("9H"), cards("9D")]);
        store.cardsDropped({from: {column: 0, index: 0}, to: 1});
        // the 8 goes back and forth between the two nines
        for (let i = 1; i < 150; i++) {
            const from = i % 2 === 1 ? 1 : 2;
            store.cardsDropped({from: {column: from, index: 1}, to: 3 - from});
        }
        expect(values().moveCount).toBe(150);
        expect(spiderSaveService.load(ONE_SUIT)?.history).toHaveLength(150);
    });

    it("resumes the saved game, undo included", () => {
        deal([cards("_4D", "8S"), cards("9H")]);
        store.cardsDropped({from: {column: 0, index: 1}, to: 1});
        const resumed = new SpiderGameStore({audioService, spiderSaveService, clockService, stopwatchService, spiderSolutionService}, listener);

        resumed.restore({suitCount: 1, cardCount: 104});

        const resumedValues = resumed.values();
        expect(resumedValues.moveCount).toBe(1);
        expect(resumedValues.columns[1].map(c => c.card)).toEqual(["9H", "8S"]);
        resumed.undo();
        expect(resumed.values().columns[0].map(c => c.card)).toEqual(["4D", "8S"]);
    });

    it("saves the current position and goes back to it with its undo, counting one move", () => {
        deal([cards("_4D", "8S", "7S"), cards("8H"), cards("9D")]);
        store.cardsDropped({from: {column: 0, index: 2}, to: 1});
        store.savePosition(1000);
        store.cardsDropped({from: {column: 0, index: 1}, to: 2});
        expect(column(0)).toEqual(["4D"]);
        expect(values().moveCount).toBe(2);

        store.restorePosition(0);

        expect(column(0)).toEqual(["_4D", "8S"]);
        expect(column(1)).toEqual(["8H", "7S"]);
        expect(values().moveCount).toBe(3);
        expect(values().positions).toHaveLength(1);
        store.undo();
        expect(column(0)).toEqual(["_4D", "8S", "7S"]);
        expect(values().canUndo).toBe(false);
    });

    it("keeps three positions at most, a new one replacing the oldest", () => {
        deal([cards("8S"), cards("9H"), cards("9D")]);
        for (const savedAt of [1, 2, 3]) store.savePosition(savedAt);
        expect(values().replacedPosition?.savedAt).toBe(1);

        store.savePosition(4);

        expect(values().positions.map(p => p.savedAt)).toEqual([2, 3, 4]);
    });

    it("deletes a saved position", () => {
        deal([cards("8S"), cards("9H")]);
        store.savePosition(1);
        store.savePosition(2);

        store.deletePosition(0);

        expect(values().positions.map(p => p.savedAt)).toEqual([2]);
        expect(spiderSaveService.load(ONE_SUIT)?.positions).toHaveLength(1);
    });

    it("keeps the saved positions with the game, and drops them for a new game", () => {
        deal([cards("_4D", "8S"), cards("9H")]);
        store.savePosition(1);
        const resumed = new SpiderGameStore({audioService, spiderSaveService, clockService, stopwatchService, spiderSolutionService}, listener);

        resumed.restore(ONE_SUIT);
        expect(resumed.values().positions).toHaveLength(1);

        resumed.deal(ONE_SUIT);
        expect(resumed.values().positions).toEqual([]);
    });

    it("forgets the saved game once it is won", () => {
        const completed = Array<Table["completed"][number]>(7).fill("S");
        deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});

        store.cardsDropped({from: {column: 1, index: 0}, to: 0});

        expect(spiderSaveService.load(ONE_SUIT)).toBeNull();
    });

    it("dates the won game, with its kind and its moves", () => {
        const completed = Array<Table["completed"][number]>(7).fill("S");
        deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});
        expect(values().win).toBeNull();

        store.cardsDropped({from: {column: 1, index: 0}, to: 0});

        expect(values().win).toEqual({...ONE_SUIT, moveCount: 1, elapsedMs: 0, wonAt: clockService.now(), usedUndo: false, usedHint: false});
    });

    describe("time", () => {
        // the ace goes to an empty column, then wins on the sequence
        const dealAlmostWon = () => {
            const completed = Array<Table["completed"][number]>(7).fill("S");
            deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});
        };

        it("measures the time from the first move, saves it with the game, and stops it when the game is won", () => {
            dealAlmostWon();
            // the player looks at the cards before the first move
            stopwatchService.play(20_000);
            expect(stopwatchService.isRunning()).toBe(false);
            store.cardsDropped({from: {column: 1, index: 0}, to: 2});
            expect(stopwatchService.isRunning()).toBe(true);
            stopwatchService.play(30_000);
            store.hidden();
            expect(spiderSaveService.load(ONE_SUIT)?.elapsedMs).toBe(30_000);

            stopwatchService.play(12_000);
            store.cardsDropped({from: {column: 2, index: 0}, to: 0});

            expect(values().win?.elapsedMs).toBe(42_000);
            expect(stopwatchService.isRunning()).toBe(false);
        });

        it("keeps the time played when the player leaves, and goes on from there when the game is resumed", () => {
            dealAlmostWon();
            store.cardsDropped({from: {column: 1, index: 0}, to: 2});
            stopwatchService.play(50_000);

            store.leave();
            expect(stopwatchService.isRunning()).toBe(false);
            expect(spiderSaveService.load(ONE_SUIT)?.elapsedMs).toBe(50_000);

            store.restore(ONE_SUIT);
            expect(stopwatchService.start).toHaveBeenLastCalledWith(50_000);
        });

        it("keeps the time when the application goes to the background", () => {
            dealAlmostWon();
            store.cardsDropped({from: {column: 1, index: 0}, to: 2});
            stopwatchService.play(8_000);

            store.hidden();

            expect(spiderSaveService.load(ONE_SUIT)?.elapsedMs).toBe(8_000);
        });

        it("does not time a game started before the time was measured", () => {
            dealAlmostWon();
            store.cardsDropped({from: {column: 1, index: 0}, to: 2});
            const saved = spiderSaveService.load(ONE_SUIT);
            if (saved === null) throw new Error("not saved");
            spiderSaveService.save(ONE_SUIT, {...saved, elapsedMs: null});

            store.restore(ONE_SUIT);
            stopwatchService.play(5_000);
            store.cardsDropped({from: {column: 2, index: 0}, to: 0});

            expect(values().win?.elapsedMs).toBeNull();
        });

        it("starts the clock at the first move of a resumed game that had none", () => {
            dealAlmostWon();
            store.savePosition(1000);
            store.restore(ONE_SUIT);
            expect(stopwatchService.isRunning()).toBe(false);

            store.restorePosition(0);

            expect(stopwatchService.isRunning()).toBe(true);
        });
    });

    describe("deal again, daily challenge, what helped", () => {
        it("deals the won deal again, and keeps its seed with the saved game", () => {
            store.deal({suitCount: 2, cardCount: 52});
            const dealt = values().columns;
            store.stockClicked();
            expect(spiderSaveService.load({suitCount: 2, cardCount: 52})?.seed).toEqual(expect.any(Number));

            store.replay();

            expect(values().columns).toEqual(dealt);
            expect(values().moveCount).toBe(0);
        });

        it("cannot deal again a game whose deal is not known", () => {
            deal([cards("7S"), cards("9H")]);
            expect(values().canReplay).toBe(false);

            store.replay();

            expect(column(0)).toEqual(["7S"]);
        });

        it("deals the daily challenge of a day the same each time, and saves it apart", () => {
            const daily = {suitCount: 1, cardCount: 26, daily: "2026-11-29"};
            store.deal(daily);
            const dealt = values().columns;
            store.stockClicked();
            expect(spiderSaveService.load(daily)).not.toBeNull();
            expect(spiderSaveService.load({suitCount: 1, cardCount: 26})).toBeNull();

            store.deal(daily);
            expect(values().columns).toEqual(dealt);
        });

        it("remembers an undo and a hint, for the achievements", () => {
            deal([cards("_4D", "8S"), cards("9H")]);
            expect(values().savedGame).toEqual(expect.objectContaining({usedUndo: false, usedHint: false}));

            store.hint();
            expect(values().savedGame.usedHint).toBe(true);
            store.cardsDropped({from: {column: 0, index: 1}, to: 1});
            expect(values().savedGame.usedUndo).toBe(false);
            store.undo();

            expect(values().savedGame.usedUndo).toBe(true);
        });
    });
});

describe("spider solution", () => {
    // a short deal, that the solver wins in a few hundredths of a second
    const SHORT = {cardCount: 26, suitCount: 1};
    const seed = (SOLVABLE_DEAL_SEEDS[26]?.[1] ?? [])[0];
    // the deal, then a first move: a row dealt from the stock, so that the game is kept
    const startGame = () => {
        store.deal({...SHORT, seed});
        store.stockClicked();
    };

    beforeEach(() => {
        listener.gameEnded.mockClear();
        listener.winRecorded.mockClear();
    });

    it("gives up the game: it is no longer kept, its time stops, and the cards go back to the deal", () => {
        startGame();
        expect(spiderSaveService.load(SHORT)).not.toBeNull();

        store.showSolution();

        expect(spiderSaveService.load(SHORT)).toBeNull();
        expect(listener.gameEnded).toHaveBeenCalled();
        expect(stopwatchService.pause).toHaveBeenCalled();
        expect(values().table).toEqual(dealSeededTable(SHORT, seed));
        expect(values().isSearchingSolution).toBe(true);
        expect(values().canUndo).toBe(false);
        expect(values().canShowSolution).toBe(false);
    });

    it("plays the solution step by step, back and forth, until the deal is won, without recording a win", async () => {
        startGame();
        store.showSolution();
        await spiderSolutionService.answer();
        const count = values().solutionStepCount;
        expect(count).toBeGreaterThan(0);
        expect(values().canTakeBackStep).toBe(false);

        store.nextSolutionStep();
        const afterFirst = values().table;
        store.nextSolutionStep();
        store.previousSolutionStep();
        expect(values().solutionPlayed).toBe(1);
        expect(values().table).toEqual(afterFirst);

        for (let i = 1; i < count; i++) store.nextSolutionStep();

        expect(values().isWon).toBe(true);
        expect(values().hasGameEnded).toBe(true);
        expect(values().canPlayNextStep).toBe(false);
        expect(listener.winRecorded).not.toHaveBeenCalled();
        expect(values().win).toBeNull();
        expect(spiderSaveService.load(SHORT)).toBeNull();
        store.victoryShown();
        expect(audioService.playApplause).not.toHaveBeenCalled();
    });

    it("ignores the moves of the player while the solution is shown", async () => {
        startGame();
        store.showSolution();
        await spiderSolutionService.answer();
        const table = values().table;

        store.stockClicked();
        store.hint();
        store.undo();
        store.savePosition(1);

        expect(values().table).toBe(table);
        expect(values().hint).toBeNull();
        expect(values().positions).toEqual([]);
    });

    it("ignores the solution found for a game left since", async () => {
        startGame();
        store.showSolution();
        store.deal(SHORT);
        await spiderSolutionService.answer();

        expect(values().isShowingSolution).toBe(false);
        expect(values().canShowSolution).toBe(true);
    });

    it("offers no solution for a game whose deal is not known", () => {
        deal([cards("_4D", "8S"), cards("9H")]);

        store.showSolution();

        expect(values().canShowSolution).toBe(false);
        expect(values().isShowingSolution).toBe(false);
    });
});
