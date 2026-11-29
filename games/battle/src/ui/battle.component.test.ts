import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {BattleStore} from "./battle.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "@cardgames/table-kit/test/fakes.ts";
import {fakeBattleSaveService} from "../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "@cardgames/table-kit/adapters/scheduler.adapter.ts";


let audioService: ReturnType<typeof fakeAudioService>;
let settingsService: ReturnType<typeof fakeSettingsService>;
let store: BattleStore;

beforeEach(() => {
    vi.useFakeTimers();
    audioService = fakeAudioService();
    settingsService = fakeSettingsService({cardCounts: {bataille: 16}});
    store = new BattleStore({audioService, settingsService, schedulerService: new TimeoutSchedulerAdapter(), battleSaveService: fakeBattleSaveService()});
});
afterEach(() => {
    vi.useRealTimers();
});

describe("battle", () => {
    it("starts a game with the card count chosen on the start screen", async () => {
        store.startGame();
        await vi.runAllTimersAsync();

        expect(store.getState().isStarted).toBe(true);
        expect(store.game.values().cardsWithLocation).toHaveLength(16);
    });

    it("goes back to the menu and stops all sounds when the player wants the menu at the end of a game", async () => {
        store.startGame();
        await vi.runAllTimersAsync();

        store.goHome();

        expect(store.getState().isStarted).toBe(false);
        expect(audioService.stopAll).toHaveBeenCalled();
    });

    it("deals a new game with the same options when the player wants to play again", async () => {
        store.startGame();
        await vi.runAllTimersAsync();

        store.playAgain();
        await vi.runAllTimersAsync();

        expect(store.getState().isStarted).toBe(true);
        expect(store.game.values().cardsWithLocation).toHaveLength(16);
    });

    it("forgets the pending steps of a round when going home in the middle of it", async () => {
        store.startGame();
        await vi.runAllTimersAsync();
        store.game.playerClicked(0);

        store.goHome();

        expect(vi.getTimerCount()).toBe(0);
    });

    it("starts a game between two humans when the second seat is a human", async () => {
        store.setup.setPlayers(2);
        store.startGame();
        await vi.runAllTimersAsync();

        expect(store.game.values().isSolo).toBe(false);
    });

    it("deals the same number of cards to 6 players, the others set aside", async () => {
        store.setup.setPlayers(6);
        store.startGame();
        await vi.runAllTimersAsync();

        expect(store.game.values().seatCount).toBe(6);
        // 16 cards give fewer than 4 cards to each player: 32 cards are played
        expect(store.game.values().seats.map(seat => seat.cardCount)).toEqual([5, 5, 5, 5, 5, 5]);
        expect(store.game.values().isSolo).toBe(false);
    });

    it("gives the names typed on the setup screen to the game", async () => {
        store.setup.setPlayers(2);
        store.setup.renamePlayer(0, "Tom");
        store.startGame();
        await vi.runAllTimersAsync();

        expect(store.game.values().seats.map(seat => seat.name)).toEqual(["Tom", null]);
    });

    it("offers to resume the game left by going back, and resumes it as it was", async () => {
        const battleSaveService = fakeBattleSaveService();
        const battle = new BattleStore({audioService, settingsService, schedulerService: new TimeoutSchedulerAdapter(), battleSaveService});
        expect(battle.canResume()).toBe(false);
        battle.startGame();
        await vi.runAllTimersAsync();
        battle.game.playerClicked(0);
        await vi.runAllTimersAsync();
        // a tap sends the cards to the winner
        battle.game.playerClicked(0);
        await vi.runAllTimersAsync();
        const afterOneRound = battle.game.values().cardsWithLocation;

        battle.goHome();
        expect(battle.canResume()).toBe(true);

        // the application is started again
        const next = new BattleStore({audioService, settingsService, schedulerService: new TimeoutSchedulerAdapter(), battleSaveService});
        expect(next.canResume()).toBe(true);
        next.resume();
        await vi.runAllTimersAsync();

        expect(next.getState().isStarted).toBe(true);
        expect(next.game.values().cardsWithLocation).toEqual(afterOneRound);
        expect(next.game.values().canPlay).toEqual([true, true]);
    });

    it("does not offer to resume a game left before any card was played", async () => {
        store.startGame();
        await vi.runAllTimersAsync();
        store.goHome();

        expect(store.canResume()).toBe(false);
    });

    it("keeps one game for each kind of game: a game with other players does not replace it", async () => {
        const battleSaveService = fakeBattleSaveService();
        const battle = new BattleStore({audioService, settingsService, schedulerService: new TimeoutSchedulerAdapter(), battleSaveService});
        // a game against the computer is left after one round
        battle.startGame();
        await vi.runAllTimersAsync();
        battle.game.playerClicked(0);
        await vi.runAllTimersAsync();
        battle.game.playerClicked(0);
        await vi.runAllTimersAsync();
        const soloGame = battle.game.values().cardsWithLocation;
        battle.goHome();

        // with two humans, there is no game to resume; a new one is started and left after one round
        battle.setup.setPlayers(2);
        expect(battle.canResume()).toBe(false);
        battle.startGame();
        await vi.runAllTimersAsync();
        battle.game.playerClicked(0);
        battle.game.playerClicked(1);
        await vi.runAllTimersAsync();
        battle.game.playerClicked(0);
        await vi.runAllTimersAsync();
        battle.goHome();
        expect(battle.canResume()).toBe(true);
        expect(battleSaveService.savedVariants()).toHaveLength(2);

        // back to Solo: the game against the computer is still there
        battle.setup.setPlayers(1);
        expect(battle.canResume()).toBe(true);
        battle.resume();
        await vi.runAllTimersAsync();
        expect(battle.game.values().isSolo).toBe(true);
        expect(battle.game.values().cardsWithLocation).toEqual(soloGame);
    });

    it("no longer offers to resume a game that has ended", async () => {
        store.startGame();
        await vi.runAllTimersAsync();
        store.listener.gameEnded();
        store.goHome();

        expect(store.canResume()).toBe(false);
    });
});
