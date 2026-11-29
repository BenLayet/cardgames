import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {initTestStore, type TestStore} from "@softer-components/test-utilities";

import {memoryDef, type MemoryContract} from "./memory.component.ts";
import {fakeAudioService, fakeMemorySaveService, fakeSettingsService} from "../../../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "../../../adapters/scheduler.adapter.ts";
import {isPair} from "../../../model/memory.model.ts";
import {HIDE_DELAY_MS} from "./game/game.component.effects.ts";

const setupPath: [string, string][] = [["setup", "0"]];
const gamePath: [string, string][] = [["game", "0"]];

let memorySaveService: ReturnType<typeof fakeMemorySaveService>;
let store: TestStore<MemoryContract>;

beforeEach(() => {
    vi.useFakeTimers();
    memorySaveService = fakeMemorySaveService();
    store = initTestStore(memoryDef({
        audioService: fakeAudioService(), settingsService: fakeSettingsService(),
        schedulerService: new TimeoutSchedulerAdapter(), memorySaveService,
    }));
});
afterEach(() => {
    vi.useRealTimers();
});

const game = () => store.getValues("/game");
const cards = () => game().cardsWithLocation().map(c => c.card);
const click = (index: number) => store.when({name: "placeClicked", payload: index, statePath: gamePath});
const start = async (players = 1) => {
    if (players > 1) await store.when({name: "setPlayersRequested", payload: players, statePath: setupPath});
    await store.when({name: "startGameRequested", statePath: setupPath});
};
// the places of a pair not found yet, and of two cards that do not match
const aPair = (): [number, number] => {
    const all = cards();
    const owners = game().owners();
    const first = all.findIndex((card, index) => owners[index] === null && all.some((other, j) => owners[j] === null && isPair(card, other)));
    return [first, all.findIndex(other => isPair(all[first], other))];
};
const noPair = (): [number, number] => {
    const all = cards();
    const owners = game().owners();
    const first = owners.findIndex(owner => owner === null);
    return [first, all.findIndex((other, j) => j !== first && owners[j] === null && !isPair(all[first], other))];
};

describe("memory", () => {
    it("deals a grid of the number of cards chosen, face down, for a player alone", async () => {
        await start();

        expect(store.getValues("").isStarted()).toBe(true);
        expect(game().cardsWithLocation()).toHaveLength(16);
        expect(game().cardsWithLocation().every(c => !c.placement.faceUp)).toBe(true);
        expect(game().isSolo()).toBe(true);
    });

    it("keeps a pair turned over: the player plays again", async () => {
        await start(2);
        const [first, second] = aPair();
        await click(first);
        await click(second);

        expect(game().pairs()).toEqual([1, 0]);
        expect(game().turn()).toBe(0);
        expect(game().owners()[first]).toBe(0);
        expect(game().cardsWithLocation()[first].placement.faceUp).toBe(true);
    });

    it("turns back two cards that do not match after a while, then the next player plays", async () => {
        await start(2);
        const [first, second] = noPair();
        await click(first);
        await click(second);
        expect(game().isWaitingToHide()).toBe(true);
        // no third card can be turned over meanwhile
        await vi.advanceTimersByTimeAsync(HIDE_DELAY_MS - 100);
        expect(game().turn()).toBe(0);

        await vi.advanceTimersByTimeAsync(100);
        expect(game().isWaitingToHide()).toBe(false);
        expect(game().turn()).toBe(1);
        expect(game().cardsWithLocation().every(c => !c.placement.faceUp)).toBe(true);
    });

    it("turns back two cards that do not match as soon as the table is tapped", async () => {
        await start(2);
        const [first, second] = noPair();
        await click(first);
        await click(second);
        await click(0);

        expect(game().turn()).toBe(1);
        // the timer of the cards already turned back does nothing more
        await vi.advanceTimersByTimeAsync(HIDE_DELAY_MS);
        expect(game().turn()).toBe(1);
        expect(game().attempts()).toEqual([1, 0]);
    });

    it("does not offer to resume a game left before any card was turned over", async () => {
        await start();
        await store.when({name: "goHomeRequested", statePath: []});

        expect(store.getValues("").canResume()).toBe(false);
        expect(memorySaveService.save).not.toHaveBeenCalled();
    });

    it("offers to resume the game left by going back, and resumes it as it was, in place", async () => {
        await start();
        const [first, second] = aPair();
        await click(first);
        await click(second);
        const grid = cards();
        await store.when({name: "goHomeRequested", statePath: []});
        expect(store.getValues("").canResume()).toBe(true);

        await store.when({name: "resumeRequested", statePath: []});

        expect(cards()).toEqual(grid);
        expect(game().foundPairCount()).toBe(1);
        expect(game().isRestored()).toBe(true);
    });

    it("keeps one game for each number of players", async () => {
        await start();
        const [first] = aPair();
        await click(first);
        await store.when({name: "goHomeRequested", statePath: []});
        await store.when({name: "setPlayersRequested", payload: 2, statePath: setupPath});

        expect(store.getValues("").canResume()).toBe(false);
    });

    it("ends once every pair is found, counting the attempts, and no longer offers to resume it", async () => {
        await start();
        for (let pair = 0; pair < 8; pair++) {
            const [first, second] = aPair();
            await click(first);
            await click(second);
        }

        expect(game().hasGameEnded()).toBe(true);
        expect(game().attempts()).toEqual([8]);
        expect(game().winners()).toEqual([0]);
        expect(memorySaveService.clear).toHaveBeenLastCalledWith({players: "solo", cardCount: 16});
        await store.when({name: "menuRequested", statePath: gamePath});
        expect(store.getValues("").canResume()).toBe(false);
    });

    it("deals the same grid again to replay it, and a new grid to play again", async () => {
        await start();
        const grid = cards();
        await store.when({name: "replayRequested", statePath: gamePath});
        expect(cards()).toEqual(grid);
        expect(game().hasPlayed()).toBe(false);

        await store.when({name: "playAgainRequested", statePath: gamePath});
        expect(cards()).not.toEqual(grid);
    });
});
