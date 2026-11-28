import {beforeEach, describe, expect, it} from "vitest";

import {SpiderStore, victoryOf} from "./spider.component.store.ts";
import {gameView} from "./game/game.component.selectors.ts";
import type {Card} from "../../../model/deck.model.ts";
import type {Table} from "../../../model/spider.model.ts";
import {fakeAudioService, fakeClockService, fakeSettingsService, fakeSpiderRecordsService, fakeSpiderSaveService, fakeStopwatchService} from "../../../test/fakes.ts";

let nextId = 0;
const spades = (ranks: string) => ranks.split("").map(rank => ({id: nextId++, card: `${rank}S` as Card, faceUp: true}));
// the game is won with the move of the last ace on its sequence
const winGame = (spider: SpiderStore) => {
    spider.game.tableDealt({
        columns: [spades("KQJT98765432"), spades("A"), ...Array.from({length: 8}, () => [])],
        stock: [],
        completed: Array<Table["completed"][number]>(7).fill("S"),
    });
    spider.game.cardsDropped({from: {column: 1, index: 0}, to: 0});
};

let audioService: ReturnType<typeof fakeAudioService>;
let store: SpiderStore;

beforeEach(() => {
    audioService = fakeAudioService();
    store = new SpiderStore({
        audioService,
        settingsService: fakeSettingsService({suitCount: 4}),
        spiderSaveService: fakeSpiderSaveService(),
        spiderRecordsService: fakeSpiderRecordsService(),
        clockService: fakeClockService(),
        stopwatchService: fakeStopwatchService(),
    });
});

describe("spider", () => {
    it("starts a game with the number of suits chosen on the setup screen", () => {
        store.startGame();

        expect(store.getState().isStarted).toBe(true);
        const suits = new Set(gameView(store.game.getState()).columns.flat().map(c => c.card.charAt(1)));
        expect(suits.size).toBe(4);
    });

    it("goes back to the setup screen when the player wants the menu at the end of a game", () => {
        store.startGame();

        store.goHome();

        expect(store.getState().isStarted).toBe(false);
    });

    it("deals a new game with the same options when the player wants to play again", () => {
        store.startGame();
        winGame(store);

        store.startGame();

        expect(store.getState().isStarted).toBe(true);
        expect(gameView(store.game.getState()).hasGameEnded).toBe(false);
        expect(new Set(gameView(store.game.getState()).columns.flat().map(c => c.card.charAt(1))).size).toBe(4);
    });

    it("offers to resume a saved game, and resumes it", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const first = new SpiderStore({audioService, settingsService: fakeSettingsService(), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService()});
        expect(first.canResume()).toBe(false);
        first.startGame();
        // a game is kept from its first move: a row dealt from the stock
        first.game.stockClicked();
        const dealt = gameView(first.game.getState()).columns;

        // the application is started again
        const next = new SpiderStore({audioService, settingsService: fakeSettingsService(), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService()});
        expect(next.canResume()).toBe(true);
        next.resume();

        expect(next.getState().isStarted).toBe(true);
        expect(gameView(next.game.getState()).columns).toEqual(dealt);
    });

    it("no longer offers to resume a game that was won", () => {
        store.startGame();
        expect(store.canResume()).toBe(false);
        winGame(store);
        store.goHome();

        expect(store.canResume()).toBe(false);
    });

    it("offers to resume the game left by going home", () => {
        store.startGame();
        store.game.stockClicked();
        store.goHome();

        expect(store.canResume()).toBe(true);
    });

    it("does not offer to resume a game left before its first move, and the new game replaces the one to resume", () => {
        store.startGame();
        store.game.stockClicked();
        store.goHome();

        store.startGame();
        store.goHome();

        expect(store.canResume()).toBe(false);
    });

    it("keeps one game for each number of suits, and resumes the one of the chosen number", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const spider = new SpiderStore({audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService()});
        spider.startGame();
        spider.game.stockClicked();
        spider.goHome();
        spider.setup.setSuitCount(4);
        // no game was started with 4 suits
        expect(spider.canResume()).toBe(false);
        spider.startGame();
        spider.game.stockClicked();
        const fourSuits = gameView(spider.game.getState()).columns;
        spider.goHome();

        spider.setup.setSuitCount(1);
        expect(spider.canResume()).toBe(true);
        expect(spiderSaveService.savedVariants()).toEqual([{suitCount: 1, cardCount: 104}, {suitCount: 4, cardCount: 104}]);

        spider.setup.setSuitCount(4);
        spider.resume();
        expect(gameView(spider.game.getState()).columns).toEqual(fourSuits);
    });

    it("keeps one game for each number of cards, and deals the chosen number", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const spider = new SpiderStore({audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService()});
        spider.startGame();
        spider.game.stockClicked();
        spider.goHome();
        spider.setup.setCardCount(52);
        expect(spider.canResume()).toBe(false);

        spider.startGame();
        expect(gameView(spider.game.getState()).columns).toHaveLength(8);
        spider.game.stockClicked();
        spider.goHome();

        expect(spiderSaveService.savedVariants()).toEqual([{suitCount: 1, cardCount: 104}, {suitCount: 1, cardCount: 52}]);
        spider.resume();
        expect(gameView(spider.game.getState()).columns).toHaveLength(8);
    });

    it("forgets only the won game of its number of suits", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const spider = new SpiderStore({audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService()});
        spider.startGame();
        spider.game.stockClicked();
        spider.goHome();
        spider.setup.setSuitCount(2);
        spider.startGame();

        winGame(spider);
        spider.goHome();

        expect(spider.canResume()).toBe(false);
        spider.setup.setSuitCount(1);
        expect(spider.canResume()).toBe(true);
    });

    describe("records", () => {
        const win = (moveCount: number, wonAt: number, elapsedMs: number | null = 1000 * moveCount) =>
            ({cardCount: 104, suitCount: 4, moveCount, elapsedMs, wonAt});
        const spiderWith = (spiderRecordsService: ReturnType<typeof fakeSpiderRecordsService>, clockService = fakeClockService()) =>
            new SpiderStore({
                audioService, settingsService: fakeSettingsService({suitCount: 4}), spiderSaveService: fakeSpiderSaveService(),
                spiderRecordsService, clockService, stopwatchService: fakeStopwatchService(),
            });
        // the game won is kept, then the victory tells its place among the kept ones
        const winRecorded = (spider: SpiderStore, moveCount: number, wonAt: number) => {
            spider.winRecorded(win(moveCount, wonAt));
            return victoryOf(spider.getState().wins, win(moveCount, wonAt));
        };

        it("keeps the won games, and ranks the last one among the best of its kind", () => {
            const spiderRecordsService = fakeSpiderRecordsService([win(120, 1), win(100, 2)]);
            const spider = spiderWith(spiderRecordsService);
            spider.startGame();

            const victory = winRecorded(spider, 110, 3);

            expect(victory).toEqual({
                win: win(110, 3), moveRank: {rank: 2, period: "all"}, timeRank: {rank: 2, period: "all"}, bestMoves: win(100, 2), bestTime: win(100, 2),
            });
            expect(spiderRecordsService.load()).toEqual([win(120, 1), win(100, 2), win(110, 3)]);
        });

        it("tells a new record, and the best game when the won one is not among the best", () => {
            const wins = Array.from({length: 10}, (_, i) => win(100 + i, i));
            const spider = spiderWith(fakeSpiderRecordsService(wins));
            spider.startGame();

            expect(winRecorded(spider, 150, 20)).toEqual({
                win: win(150, 20), moveRank: null, timeRank: null, bestMoves: win(100, 0), bestTime: win(100, 0),
            });

            expect(winRecorded(spider, 90, 21).moveRank).toEqual({rank: 1, period: "all"});
        });

        it("clears every record", () => {
            const spiderRecordsService = fakeSpiderRecordsService([win(120, 1)]);
            const spider = spiderWith(spiderRecordsService);

            spider.clearRecords();

            expect(spider.getState().wins).toEqual([]);
            expect(spiderRecordsService.load()).toEqual([]);
        });

        it("records the game won to the end", () => {
            const spiderRecordsService = fakeSpiderRecordsService();
            const clockService = fakeClockService(5000);
            const spider = spiderWith(spiderRecordsService, clockService);
            spider.startGame();

            winGame(spider);

            expect(spiderRecordsService.load()).toEqual([{cardCount: 104, suitCount: 4, moveCount: 1, elapsedMs: 0, wonAt: 5000}]);
            expect(spider.victory()?.moveRank).toEqual({rank: 1, period: "all"});
        });
    });
});
