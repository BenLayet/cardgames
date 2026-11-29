import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {MemoryStore} from "./memory.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "@cardgames/table-kit/test/fakes.ts";
import {fakeMemorySaveService} from "../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "@cardgames/table-kit/adapters/scheduler.adapter.ts";
import {isPair} from "../domain/memory.model.ts";
import {HIDE_DELAY_MS} from "./game/game.component.store.ts";


let memorySaveService: ReturnType<typeof fakeMemorySaveService>;
let store: MemoryStore;

beforeEach(() => {
    vi.useFakeTimers();
    memorySaveService = fakeMemorySaveService();
    store = new MemoryStore({
        audioService: fakeAudioService(), settingsService: fakeSettingsService(),
        schedulerService: new TimeoutSchedulerAdapter(), memorySaveService,
    });
});
afterEach(() => {
    vi.useRealTimers();
});

const game = () => store.game.values();
const cards = () => game().cardsWithLocation.map(c => c.card);
const click = (index: number) => store.game.placeClicked(index);
const start = (players = 1) => {
    if (players > 1) store.setup.setPlayers(players);
    store.startGame();
};
// the places of a pair not found yet, and of two cards that do not match
const aPair = (): [number, number] => {
    const all = cards();
    const owners = game().owners;
    const first = all.findIndex((card, index) => owners[index] === null && all.some((other, j) => owners[j] === null && isPair(card, other)));
    return [first, all.findIndex(other => isPair(all[first], other))];
};
const noPair = (): [number, number] => {
    const all = cards();
    const owners = game().owners;
    const first = owners.findIndex(owner => owner === null);
    return [first, all.findIndex((other, j) => j !== first && owners[j] === null && !isPair(all[first], other))];
};

describe("memory", () => {
    it("deals a grid of the number of cards chosen, face down, for a player alone", () => {
        start();

        expect(store.getState().isStarted).toBe(true);
        expect(game().cardsWithLocation).toHaveLength(16);
        expect(game().cardsWithLocation.every(c => !c.placement.faceUp)).toBe(true);
        expect(game().isSolo).toBe(true);
    });

    it("keeps a pair turned over: the player plays again", () => {
        start(2);
        const [first, second] = aPair();
        click(first);
        click(second);

        expect(game().pairs).toEqual([1, 0]);
        expect(game().turn).toBe(0);
        expect(game().owners[first]).toBe(0);
        expect(game().cardsWithLocation[first].placement.faceUp).toBe(true);
    });

    it("turns back two cards that do not match after a while, then the next player plays", async () => {
        start(2);
        const [first, second] = noPair();
        click(first);
        click(second);
        expect(game().isWaitingToHide).toBe(true);
        // no third card can be turned over meanwhile
        await vi.advanceTimersByTimeAsync(HIDE_DELAY_MS - 100);
        expect(game().turn).toBe(0);

        await vi.advanceTimersByTimeAsync(100);
        expect(game().isWaitingToHide).toBe(false);
        expect(game().turn).toBe(1);
        expect(game().cardsWithLocation.every(c => !c.placement.faceUp)).toBe(true);
    });

    it("turns back two cards that do not match as soon as the table is tapped", async () => {
        start(2);
        const [first, second] = noPair();
        click(first);
        click(second);
        click(0);

        expect(game().turn).toBe(1);
        // the timer of the cards already turned back does nothing more
        await vi.advanceTimersByTimeAsync(HIDE_DELAY_MS);
        expect(game().turn).toBe(1);
        expect(game().attempts).toEqual([1, 0]);
    });

    it("does not offer to resume a game left before any card was turned over", () => {
        start();
        store.goHome();

        expect(store.canResume()).toBe(false);
        expect(memorySaveService.save).not.toHaveBeenCalled();
    });

    it("offers to resume the game left by going back, and resumes it as it was, in place", () => {
        start();
        const [first, second] = aPair();
        click(first);
        click(second);
        const grid = cards();
        store.goHome();
        expect(store.canResume()).toBe(true);

        store.resume();

        expect(cards()).toEqual(grid);
        expect(game().foundPairCount).toBe(1);
        expect(game().isRestored).toBe(true);
    });

    it("keeps one game for each number of players", () => {
        start();
        const [first] = aPair();
        click(first);
        store.goHome();
        store.setup.setPlayers(2);

        expect(store.canResume()).toBe(false);
    });

    it("ends once every pair is found, counting the attempts, and no longer offers to resume it", () => {
        start();
        for (let pair = 0; pair < 8; pair++) {
            const [first, second] = aPair();
            click(first);
            click(second);
        }

        expect(game().hasGameEnded).toBe(true);
        expect(game().attempts).toEqual([8]);
        expect(game().winners).toEqual([0]);
        expect(memorySaveService.clear).toHaveBeenLastCalledWith({players: "solo", cardCount: 16});
        store.goHome();
        expect(store.canResume()).toBe(false);
    });

    it("deals the same grid again to replay it, and a new grid to play again", () => {
        start();
        const grid = cards();
        store.game.replay();
        expect(cards()).toEqual(grid);
        expect(game().hasPlayed).toBe(false);

        store.playAgain();
        expect(cards()).not.toEqual(grid);
    });
});
