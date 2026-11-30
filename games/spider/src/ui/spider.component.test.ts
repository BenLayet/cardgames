import {beforeEach, describe, expect, it} from "vitest";

import {SpiderStore} from "./spider.component.store.ts";
import {fakeAudioService, fakeClockService, fakeSettingsService, fakeStopwatchService} from "@cardgames/table-kit/test/fakes.ts";
import {fakeSpiderProgressService, fakeSpiderRecordsService, fakeSpiderSaveService, fakeSpiderSolutionService} from "../test/fakes.ts";


let audioService: ReturnType<typeof fakeAudioService>;
let store: SpiderStore;

beforeEach(() => {
    audioService = fakeAudioService();
    store = new SpiderStore({
        audioService,
        settingsService: fakeSettingsService({suitCount: 4}),
        spiderSaveService: fakeSpiderSaveService(),
        spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(),
        clockService: fakeClockService(),
        stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService(),
    });
});

describe("spider", () => {
    it("starts a game with the number of suits chosen on the setup screen", () => {
        store.startGame();

        expect(store.getState().isStarted).toBe(true);
        const suits = new Set(store.game.values().columns.flat().map(c => c.card.charAt(1)));
        expect(suits.size).toBe(4);
    });

    it("goes back to the setup screen when the player wants the menu at the end of a game", () => {
        store.startGame();

        store.goHome();

        expect(store.getState().isStarted).toBe(false);
    });

    it("deals a new game with the same options when the player wants to play again", () => {
        store.startGame();
        store.listener.gameEnded();

        store.playAgain();

        expect(store.getState().isStarted).toBe(true);
        expect(store.game.values().hasGameEnded).toBe(false);
        expect(new Set(store.game.values().columns.flat().map(c => c.card.charAt(1))).size).toBe(4);
    });

    it("offers to resume a saved game, and resumes it", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const first = new SpiderStore({audioService, settingsService: fakeSettingsService(), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService()});
        expect(first.canResume()).toBe(false);
        first.startGame();
        // a game is kept from its first move: a row dealt from the stock
        first.game.stockClicked();
        const dealt = first.game.values().columns;

        // the application is started again
        const next = new SpiderStore({audioService, settingsService: fakeSettingsService(), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService()});
        expect(next.canResume()).toBe(true);
        next.resume();

        expect(next.getState().isStarted).toBe(true);
        expect(next.game.values().columns).toEqual(dealt);
    });

    it("no longer offers to resume a game that was won", () => {
        store.startGame();
        expect(store.canResume()).toBe(false);
        store.listener.gameEnded();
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

    it("shows the clock at first, and hides it when the menu says so, the choice being kept", () => {
        const settingsService = fakeSettingsService({suitCount: 1});
        const services = {audioService, settingsService, spiderSaveService: fakeSpiderSaveService(), spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService()};
        const spider = new SpiderStore(services);
        expect(spider.showClock()).toBe(true);

        spider.setup.setChoice("clock", 0);

        expect(spider.showClock()).toBe(false);
        expect(new SpiderStore(services).showClock()).toBe(false);
    });

    it("keeps one game for each number of suits, and resumes the one of the chosen number", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const spider = new SpiderStore({audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService()});
        spider.startGame();
        spider.game.stockClicked();
        spider.goHome();
        spider.setup.setSuitCount(4);
        // no game was started with 4 suits
        expect(spider.canResume()).toBe(false);
        spider.startGame();
        spider.game.stockClicked();
        const fourSuits = spider.game.values().columns;
        spider.goHome();

        spider.setup.setSuitCount(1);
        expect(spider.canResume()).toBe(true);
        expect(spiderSaveService.savedVariants()).toEqual([{suitCount: 1, cardCount: 104}, {suitCount: 4, cardCount: 104}]);

        spider.setup.setSuitCount(4);
        spider.resume();
        expect(spider.game.values().columns).toEqual(fourSuits);
    });

    it("keeps one game for each number of cards, and deals the chosen number", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const spider = new SpiderStore({audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService()});
        spider.startGame();
        spider.game.stockClicked();
        spider.goHome();
        spider.setup.setCardCount(52);
        expect(spider.canResume()).toBe(false);

        spider.startGame();
        expect(spider.game.values().columns).toHaveLength(8);
        spider.game.stockClicked();
        spider.goHome();

        expect(spiderSaveService.savedVariants()).toEqual([{suitCount: 1, cardCount: 104}, {suitCount: 1, cardCount: 52}]);
        spider.resume();
        expect(spider.game.values().columns).toHaveLength(8);
    });

    it("forgets only the won game of its number of suits", () => {
        const spiderSaveService = fakeSpiderSaveService();
        const spider = new SpiderStore({audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService, spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(), clockService: fakeClockService(), stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService()});
        spider.startGame();
        spider.game.stockClicked();
        spider.goHome();
        spider.setup.setSuitCount(2);
        spider.startGame();

        spider.listener.gameEnded();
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
                spiderRecordsService, spiderProgressService: fakeSpiderProgressService(), clockService, stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService(),
            });
        const winRecorded = (spider: SpiderStore, moveCount: number, wonAt: number) =>
            spider.game.recordWin({...win(moveCount, wonAt), usedUndo: true, usedHint: true});

        it("keeps the won games, and ranks the last one among the best of its kind", () => {
            const spiderRecordsService = fakeSpiderRecordsService([win(120, 1), win(100, 2)]);
            const spider = spiderWith(spiderRecordsService);
            spider.startGame();

            winRecorded(spider, 110, 3);

            expect(spider.victory()).toMatchObject({
                win: win(110, 3), moveRank: {rank: 2, period: "all"}, timeRank: {rank: 2, period: "all"}, bestMoves: win(100, 2), bestTime: win(100, 2),
            });
            expect(spiderRecordsService.load()).toEqual([win(120, 1), win(100, 2), win(110, 3)]);
        });

        it("tells a new record, and the best game when the won one is not among the best", () => {
            const wins = Array.from({length: 10}, (_, i) => win(100 + i, i));
            const spider = spiderWith(fakeSpiderRecordsService(wins));
            spider.startGame();

            winRecorded(spider, 150, 20);
            expect(spider.victory()).toMatchObject({
                win: win(150, 20), moveRank: null, timeRank: null, bestMoves: win(100, 0), bestTime: win(100, 0),
            });

            winRecorded(spider, 90, 21);
            expect(spider.victory()?.moveRank).toEqual({rank: 1, period: "all"});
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

            spider.game.won();

            expect(spiderRecordsService.load()).toEqual([{cardCount: 104, suitCount: 4, moveCount: 0, elapsedMs: 0, wonAt: 5000}]);
        });
    });

    describe("daily challenge and progress", () => {
        const TODAY = new Date("2026-11-29T10:00:00").getTime();
        const spiderOn = (spiderSaveService = fakeSpiderSaveService(), spiderProgressService = fakeSpiderProgressService()) =>
            new SpiderStore({
                audioService, settingsService: fakeSettingsService({suitCount: 1}), spiderSaveService,
                spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService, clockService: fakeClockService(TODAY),
                stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService(),
            });

        it("deals the daily challenge of the day, kept apart from the game to resume", () => {
            const spiderSaveService = fakeSpiderSaveService();
            const spider = spiderOn(spiderSaveService);
            spider.startGame();
            spider.game.stockClicked();
            spider.goHome();
            expect(spider.canResumeDaily()).toBe(false);

            spider.dailyChallenge();
            expect(spider.game.values().variant).toEqual({suitCount: 1, cardCount: 104, daily: "2026-11-29"});
            spider.game.stockClicked();
            const daily = spider.game.values().columns;
            spider.goHome();

            expect(spider.canResume()).toBe(true);
            expect(spider.canResumeDaily()).toBe(true);
            spider.dailyChallenge();
            expect(spider.game.values().columns).toEqual(daily);
        });

        it("keeps the days won in a row and the achievements, and tells those unlocked by the game", () => {
            const spiderProgressService = fakeSpiderProgressService();
            const spider = spiderOn(fakeSpiderSaveService(), spiderProgressService);
            spider.dailyChallenge();

            spider.game.won();

            expect(spider.victory()).toEqual(expect.objectContaining({
                streak: 1, bestStreak: 1, unlocked: ["firstWin", "noUndo", "noHint", "pure", "fewMoves", "fast", "daily"],
            }));
            expect(spiderProgressService.load().winCount).toBe(1);
            expect(spider.victory()?.win.daily).toBe("2026-11-29");
        });
    });
});
