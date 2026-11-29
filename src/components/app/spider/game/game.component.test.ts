import {beforeEach, describe, expect, it} from "vitest";
import {initTestStore, type TestStore} from "@softer-components/test-utilities";
import type {ExtractEventNameUnion, ExtractPayload} from "@softer-components/types";

import {gameDef, type GameContract} from "./game.component.ts";
import type {Card} from "../../../../model/deck.model.ts";
import type {SpiderCard, Table} from "../../../../model/spider.model.ts";
import {fakeAudioService, fakeClockService, fakeSpiderSaveService, fakeStopwatchService} from "../../../../test/fakes.ts";

// the columns of the game with 104 cards
const COLUMN_COUNT = 10;
// the choices of the games dealt by the tests
const ONE_SUIT = {suitCount: 1, cardCount: 104};

const event = <N extends ExtractEventNameUnion<GameContract>>(name: N, payload?: ExtractPayload<GameContract, N>) =>
    ({name, payload, statePath: []});

let audioService: ReturnType<typeof fakeAudioService>;
let spiderSaveService: ReturnType<typeof fakeSpiderSaveService>;
const clockService = fakeClockService();
let stopwatchService: ReturnType<typeof fakeStopwatchService>;
let store: TestStore<GameContract>;

beforeEach(() => {
    audioService = fakeAudioService();
    spiderSaveService = fakeSpiderSaveService();
    stopwatchService = fakeStopwatchService();
    store = initTestStore(gameDef({audioService, spiderSaveService, clockService, stopwatchService}));
});

const values = () => store.getValues("");
const column = (index: number) => values().columns()[index].map(c => (c.faceUp ? "" : "_") + c.card);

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
    store.when(event("dealCompleted", {
        columns: Array.from({length: COLUMN_COUNT}, (_, i) => columns[i] ?? cards("KD")),
        stock,
        completed,
    }));

describe("spider game", () => {
    it("deals 104 cards of the chosen suits", async () => {
        await store.when(event("dealRequested", {suitCount: 2, cardCount: 104}));

        const dealt = [...values().columns().flat(), ...values().table().stock];
        expect(dealt).toHaveLength(104);
        expect(new Set(dealt.map(c => c.card.charAt(1)))).toEqual(new Set(["S", "H"]));
        expect(values().stockRowCount()).toBe(5);
    });

    it("moves the cards dropped on a column that accepts them", async () => {
        await deal([cards("_4D", "8S", "7S"), cards("9H")]);

        await store.when(event("cardsDropped", {from: {column: 0, index: 1}, to: 1}));

        expect(column(0)).toEqual(["4D"]);
        expect(column(1)).toEqual(["9H", "8S", "7S"]);
        expect(values().moveCount()).toBe(1);
        expect(audioService.playCardSlide).toHaveBeenCalled();
    });

    it("ignores a drop on a column that does not accept the cards", async () => {
        await deal([cards("7S"), cards("9H")]);

        await store.when(event("cardsDropped", {from: {column: 0, index: 0}, to: 1}));

        expect(column(0)).toEqual(["7S"]);
        expect(values().moveCount()).toBe(0);
    });

    it("moves a clicked card right away when it can only go to one column", async () => {
        await deal([cards("_4D", "8S"), cards("9H")]);

        await store.when(event("cardClicked", {column: 0, index: 1}));

        expect(column(1)).toEqual(["9H", "8S"]);
        expect(column(0)).toEqual(["4D"]);
        expect(values().selected()).toBeNull();
    });

    it("moves a clicked card right away onto the only card of its suit that can take it", async () => {
        await deal([cards("8S"), cards("9H"), cards("9S")]);

        await store.when(event("cardClicked", {column: 0, index: 0}));

        expect(column(2)).toEqual(["9S", "8S"]);
        expect(values().selected()).toBeNull();
    });

    it("shows the columns where a clicked card can go, and moves it to the one clicked next", async () => {
        await deal([cards("8S"), cards("9H"), cards("9D")]);

        await store.when(event("cardClicked", {column: 0, index: 0}));
        expect(values().selected()).toEqual({column: 0, index: 0});
        expect(values().destinations()).toEqual([1, 2]);

        await store.when(event("cardClicked", {column: 2, index: 0}));
        expect(column(2)).toEqual(["9D", "8S"]);
        expect(values().destinations()).toEqual([]);
    });

    it("offers every column where the selected card can go, the empty ones too, and moves it to a clicked empty column", async () => {
        await deal([cards("8S"), cards("9H"), [], cards("9D")]);

        await store.when(event("cardClicked", {column: 0, index: 0}));
        expect(values().destinations()).toEqual([1, 2, 3]);

        await store.when(event("columnClicked", 2));
        expect(column(2)).toEqual(["8S"]);
        expect(values().selected()).toBeNull();
    });

    it("moves a clicked card to the leftmost empty column when only empty columns can take it", async () => {
        await deal([cards("_4D", "8S"), [], []]);

        await store.when(event("cardClicked", {column: 0, index: 1}));

        expect(column(1)).toEqual(["8S"]);
        expect(column(2)).toEqual([]);
    });

    it("still moves dropped cards to any empty column", async () => {
        await deal([cards("8S"), cards("9H"), [], []]);

        await store.when(event("cardsDropped", {from: {column: 0, index: 0}, to: 3}));

        expect(column(3)).toEqual(["8S"]);
    });

    it("unselects on a click elsewhere or on the same card again", async () => {
        await deal([cards("8S"), cards("9H"), cards("9D"), cards("JC")]);

        await store.when(event("cardClicked", {column: 0, index: 0}));
        await store.when(event("columnClicked", 3));
        expect(values().selected()).toBeNull();
        expect(column(3)).toEqual(["JC"]);

        await store.when(event("cardClicked", {column: 0, index: 0}));
        await store.when(event("cardClicked", {column: 0, index: 0}));
        expect(values().selected()).toBeNull();
    });

    it("selects another card clicked while cards are selected", async () => {
        await deal([cards("8S"), cards("9H"), cards("9D"), cards("8C")]);

        await store.when(event("cardClicked", {column: 0, index: 0}));
        await store.when(event("cardClicked", {column: 3, index: 0}));

        expect(values().selected()).toEqual({column: 3, index: 0});
    });

    it("does nothing when a card that cannot be moved is clicked", async () => {
        await deal([cards("_KS", "9H", "8S"), cards("TS")]);

        await store.when(event("cardClicked", {column: 0, index: 1}));

        expect(values().selected()).toBeNull();
        expect(values().moveCount()).toBe(0);
    });

    it("selects the cards of the next hint at each press, hides the hint after the last one, and forgets it after a move", async () => {
        await deal([cards("_2C", "8S"), cards("9H"), cards("9S"), cards("_4C", "5D"), cards("6C")]);

        await store.when(event("hintRequested"));
        expect(values().hint()).toEqual({kind: "move", from: {column: 0, index: 1}});
        expect(values().selected()).toEqual({column: 0, index: 1});
        expect(values().destinations()).toEqual([1, 2]);
        await store.when(event("hintRequested"));
        expect(values().selected()).toEqual({column: 3, index: 1});
        expect(values().destinations()).toEqual([4]);
        await store.when(event("hintRequested"));
        expect(values().hint()).toBeNull();
        expect(values().selected()).toBeNull();
        await store.when(event("hintRequested"));
        expect(values().selected()).toEqual({column: 0, index: 1});

        await store.when(event("columnClicked", 2));
        expect(values().columns()[2].map(card => card.card)).toEqual(["9S", "8S"]);
        expect(values().hint()).toBeNull();
        expect(values().selected()).toBeNull();
    });

    it("hides a single hint when the button is pressed again", async () => {
        await deal([cards("_2C", "8S"), cards("9H")]);

        await store.when(event("hintRequested"));
        expect(values().hint()).toEqual({kind: "move", from: {column: 0, index: 1}});
        await store.when(event("hintRequested"));
        expect(values().hint()).toBeNull();
        expect(values().selected()).toBeNull();
        await store.when(event("hintRequested"));
        expect(values().hint()).toEqual({kind: "move", from: {column: 0, index: 1}});
    });

    it("deals a row from the stock only when no column is empty", async () => {
        const stock = cards(...Array.from({length: COLUMN_COUNT}, () => "_5C"));
        await deal([[], cards("KH", "QD")], {stock});

        await store.when(event("stockClicked"));
        expect(values().stockRowCount()).toBe(1);
        expect(values().isDealBlocked()).toBe(true);

        await store.when(event("cardsDropped", {from: {column: 1, index: 1}, to: 0}));
        await store.when(event("stockClicked"));
        expect(values().stockRowCount()).toBe(0);
        expect(column(0)).toEqual(["QD", "5C"]);
    });

    it("removes a completed sequence and wins with the eighth one", async () => {
        const completed = Array<Table["completed"][number]>(7).fill("S");
        await deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});

        await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 0}));

        expect(column(0)).toEqual([]);
        expect(values().completed()).toHaveLength(8);
        expect(values().hasGameEnded()).toBe(true);
        // the applause waits for the victory message
        expect(audioService.playApplause).not.toHaveBeenCalled();

        await store.when(event("victoryShown"));
        expect(audioService.playApplause).toHaveBeenCalled();
    });

    it("cheers a completed sequence with its sparks, not with the move that completed it", async () => {
        await deal([cards("_4D", ...SEQUENCE_WITHOUT_ACE), cards("AS")]);
        await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 0}));
        expect(audioService.playCheer).not.toHaveBeenCalled();

        await store.when(event("sequenceCelebrated"));

        expect(audioService.playCheer).toHaveBeenCalledOnce();
    });

    it("undoes the last move, including the card turned over and the sequence removed", async () => {
        await deal([cards("_4D", ...SEQUENCE_WITHOUT_ACE), cards("AS")]);
        await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 0}));
        expect(column(0)).toEqual(["4D"]);

        await store.when(event("undoRequested"));

        expect(column(0)).toEqual(["_4D", ...SEQUENCE_WITHOUT_ACE]);
        expect(column(1)).toEqual(["AS"]);
        expect(values().completed()).toEqual([]);
        expect(values().canUndo()).toBe(false);
    });

    it("starts over when the player wants to play again", async () => {
        await deal([cards("8S"), cards("9H")]);
        await store.when(event("cardsDropped", {from: {column: 0, index: 0}, to: 1}));

        await store.when(event("playAgainRequested"));

        expect(values().moveCount()).toBe(0);
        expect(values().columns().flat()).toEqual([]);
    });

    it("saves the game after each move, with what the undo needs", async () => {
        await deal([cards("_4D", "8S"), cards("9H")]);

        await store.when(event("cardsDropped", {from: {column: 0, index: 1}, to: 1}));

        const saved = spiderSaveService.load(ONE_SUIT);
        expect(saved?.moveCount).toBe(1);
        expect(saved?.table.columns[1].map(c => c.card)).toEqual(["9H", "8S"]);
        expect(saved?.history).toHaveLength(1);
    });

    it("does not keep a game before its first move, and a new game replaces the one to resume", async () => {
        await deal([cards("8S"), cards("9H")]);
        await store.when(event("cardsDropped", {from: {column: 0, index: 0}, to: 1}));
        expect(spiderSaveService.load(ONE_SUIT)).not.toBeNull();

        await store.when(event("dealRequested", ONE_SUIT));

        expect(spiderSaveService.load(ONE_SUIT)).toBeNull();
        expect(spiderSaveService.savedVariants()).toEqual([]);
    });

    it("saves every move for the undo, however long the game", async () => {
        await deal([cards("8S"), cards("9H"), cards("9D")]);
        await store.when(event("cardsDropped", {from: {column: 0, index: 0}, to: 1}));
        // the 8 goes back and forth between the two nines
        for (let i = 1; i < 150; i++) {
            const from = i % 2 === 1 ? 1 : 2;
            await store.when(event("cardsDropped", {from: {column: from, index: 1}, to: 3 - from}));
        }
        expect(values().moveCount()).toBe(150);
        expect(spiderSaveService.load(ONE_SUIT)?.history).toHaveLength(150);
    });

    it("resumes the saved game, undo included", async () => {
        await deal([cards("_4D", "8S"), cards("9H")]);
        await store.when(event("cardsDropped", {from: {column: 0, index: 1}, to: 1}));
        const resumed = initTestStore(gameDef({audioService, spiderSaveService, clockService, stopwatchService}));

        await resumed.when(event("restoreRequested", {suitCount: 1, cardCount: 104}));

        const resumedValues = resumed.getValues("");
        expect(resumedValues.moveCount()).toBe(1);
        expect(resumedValues.columns()[1].map(c => c.card)).toEqual(["9H", "8S"]);
        await resumed.when(event("undoRequested"));
        expect(resumed.getValues("").columns()[0].map(c => c.card)).toEqual(["4D", "8S"]);
    });

    it("saves the current position and goes back to it with its undo, counting one move", async () => {
        await deal([cards("_4D", "8S", "7S"), cards("8H"), cards("9D")]);
        await store.when(event("cardsDropped", {from: {column: 0, index: 2}, to: 1}));
        await store.when(event("positionSaveRequested", 1000));
        await store.when(event("cardsDropped", {from: {column: 0, index: 1}, to: 2}));
        expect(column(0)).toEqual(["4D"]);
        expect(values().moveCount()).toBe(2);

        await store.when(event("positionRestoreRequested", 0));

        expect(column(0)).toEqual(["_4D", "8S"]);
        expect(column(1)).toEqual(["8H", "7S"]);
        expect(values().moveCount()).toBe(3);
        expect(values().positions()).toHaveLength(1);
        await store.when(event("undoRequested"));
        expect(column(0)).toEqual(["_4D", "8S", "7S"]);
        expect(values().canUndo()).toBe(false);
    });

    it("keeps three positions at most, a new one replacing the oldest", async () => {
        await deal([cards("8S"), cards("9H"), cards("9D")]);
        for (const savedAt of [1, 2, 3]) await store.when(event("positionSaveRequested", savedAt));
        expect(values().replacedPosition()?.savedAt).toBe(1);

        await store.when(event("positionSaveRequested", 4));

        expect(values().positions().map(p => p.savedAt)).toEqual([2, 3, 4]);
    });

    it("deletes a saved position", async () => {
        await deal([cards("8S"), cards("9H")]);
        await store.when(event("positionSaveRequested", 1));
        await store.when(event("positionSaveRequested", 2));

        await store.when(event("positionDeleted", 0));

        expect(values().positions().map(p => p.savedAt)).toEqual([2]);
        expect(spiderSaveService.load(ONE_SUIT)?.positions).toHaveLength(1);
    });

    it("keeps the saved positions with the game, and drops them for a new game", async () => {
        await deal([cards("_4D", "8S"), cards("9H")]);
        await store.when(event("positionSaveRequested", 1));
        const resumed = initTestStore(gameDef({audioService, spiderSaveService, clockService, stopwatchService}));

        await resumed.when(event("restoreRequested", ONE_SUIT));
        expect(resumed.getValues("").positions()).toHaveLength(1);

        await resumed.when(event("dealRequested", ONE_SUIT));
        expect(resumed.getValues("").positions()).toEqual([]);
    });

    it("forgets the saved game once it is won", async () => {
        const completed = Array<Table["completed"][number]>(7).fill("S");
        await deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});

        await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 0}));

        expect(spiderSaveService.load(ONE_SUIT)).toBeNull();
    });

    it("dates the won game, with its kind and its moves", async () => {
        const completed = Array<Table["completed"][number]>(7).fill("S");
        await deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});
        expect(values().win()).toBeNull();

        await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 0}));

        expect(values().win()).toEqual({...ONE_SUIT, moveCount: 1, elapsedMs: 0, wonAt: clockService.now(), usedUndo: false, usedHint: false});
    });

    describe("time", () => {
        // the ace goes to an empty column, then wins on the sequence
        const dealAlmostWon = async () => {
            const completed = Array<Table["completed"][number]>(7).fill("S");
            await deal([cards(...SEQUENCE_WITHOUT_ACE), cards("AS"), ...NO_OTHER_CARDS], {completed});
        };

        it("measures the time from the first move, saves it with the game, and stops it when the game is won", async () => {
            await dealAlmostWon();
            // the player looks at the cards before the first move
            stopwatchService.play(20_000);
            expect(stopwatchService.isRunning()).toBe(false);
            await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 2}));
            expect(stopwatchService.isRunning()).toBe(true);
            stopwatchService.play(30_000);
            await store.when(event("gameHidden"));
            expect(spiderSaveService.load(ONE_SUIT)?.elapsedMs).toBe(30_000);

            stopwatchService.play(12_000);
            await store.when(event("cardsDropped", {from: {column: 2, index: 0}, to: 0}));

            expect(values().win()?.elapsedMs).toBe(42_000);
            expect(stopwatchService.isRunning()).toBe(false);
        });

        it("keeps the time played when the player leaves, and goes on from there when the game is resumed", async () => {
            await dealAlmostWon();
            await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 2}));
            stopwatchService.play(50_000);

            await store.when(event("gameLeft"));
            expect(stopwatchService.isRunning()).toBe(false);
            expect(spiderSaveService.load(ONE_SUIT)?.elapsedMs).toBe(50_000);

            await store.when(event("restoreRequested", ONE_SUIT));
            expect(stopwatchService.start).toHaveBeenLastCalledWith(50_000);
        });

        it("keeps the time when the application goes to the background", async () => {
            await dealAlmostWon();
            await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 2}));
            stopwatchService.play(8_000);

            await store.when(event("gameHidden"));

            expect(spiderSaveService.load(ONE_SUIT)?.elapsedMs).toBe(8_000);
        });

        it("does not time a game started before the time was measured", async () => {
            await dealAlmostWon();
            await store.when(event("cardsDropped", {from: {column: 1, index: 0}, to: 2}));
            const saved = spiderSaveService.load(ONE_SUIT);
            if (saved === null) throw new Error("not saved");
            spiderSaveService.save(ONE_SUIT, {...saved, elapsedMs: null});

            await store.when(event("restoreRequested", ONE_SUIT));
            stopwatchService.play(5_000);
            await store.when(event("cardsDropped", {from: {column: 2, index: 0}, to: 0}));

            expect(values().win()?.elapsedMs).toBeNull();
        });

        it("starts the clock at the first move of a resumed game that had none", async () => {
            await dealAlmostWon();
            await store.when(event("positionSaveRequested", 1000));
            await store.when(event("restoreRequested", ONE_SUIT));
            expect(stopwatchService.isRunning()).toBe(false);

            await store.when(event("positionRestoreRequested", 0));

            expect(stopwatchService.isRunning()).toBe(true);
        });
    });

    describe("deal again, daily challenge, what helped", () => {
        it("deals the won deal again, and keeps its seed with the saved game", async () => {
            await store.when(event("dealRequested", {suitCount: 2, cardCount: 52}));
            const dealt = values().columns();
            await store.when(event("stockClicked"));
            expect(spiderSaveService.load({suitCount: 2, cardCount: 52})?.seed).toEqual(expect.any(Number));

            await store.when(event("replayRequested"));

            expect(values().columns()).toEqual(dealt);
            expect(values().moveCount()).toBe(0);
        });

        it("cannot deal again a game whose deal is not known", async () => {
            await deal([cards("7S"), cards("9H")]);
            expect(values().canReplay()).toBe(false);

            await store.when(event("replayRequested"));

            expect(column(0)).toEqual(["7S"]);
        });

        it("deals the daily challenge of a day the same each time, and saves it apart", async () => {
            const daily = {suitCount: 1, cardCount: 26, daily: "2026-11-29"};
            await store.when(event("dealRequested", daily));
            const dealt = values().columns();
            await store.when(event("stockClicked"));
            expect(spiderSaveService.load(daily)).not.toBeNull();
            expect(spiderSaveService.load({suitCount: 1, cardCount: 26})).toBeNull();

            await store.when(event("dealRequested", daily));
            expect(values().columns()).toEqual(dealt);
        });

        it("remembers an undo and a hint, for the achievements", async () => {
            await deal([cards("_4D", "8S"), cards("9H")]);
            expect(values().savedGame()).toEqual(expect.objectContaining({usedUndo: false, usedHint: false}));

            await store.when(event("hintRequested"));
            expect(values().savedGame().usedHint).toBe(true);
            await store.when(event("cardsDropped", {from: {column: 0, index: 1}, to: 1}));
            expect(values().savedGame().usedUndo).toBe(false);
            await store.when(event("undoRequested"));

            expect(values().savedGame().usedUndo).toBe(true);
        });

        it("plays a light sound when a column is emptied", async () => {
            await deal([cards("8S"), cards("9H")]);

            await store.when(event("columnEmptied"));

            expect(audioService.playPop).toHaveBeenCalled();
        });
    });
});
