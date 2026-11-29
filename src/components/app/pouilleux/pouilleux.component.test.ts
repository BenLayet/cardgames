import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {initTestStore, type TestStore} from "@softer-components/test-utilities";

import {pouilleuxDef, type PouilleuxContract} from "./pouilleux.component.ts";
import {fakeAudioService, fakePouilleuxSaveService, fakeSettingsService} from "../../../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "../../../adapters/scheduler.adapter.ts";
import {COMPUTER_DELAY_MS} from "./game/game.component.effects.ts";
import type {SavedPouilleuxGame} from "../../../services/pouilleux-save.service.ts";
import {createDeck} from "../../../model/deck.model.ts";

const setupPath: [string, string][] = [["setup", "0"]];
const gamePath: [string, string][] = [["game", "0"]];

let audioService: ReturnType<typeof fakeAudioService>;
let pouilleuxSaveService: ReturnType<typeof fakePouilleuxSaveService>;
let store: TestStore<PouilleuxContract>;

const newStore = () => initTestStore(pouilleuxDef({
    audioService, settingsService: fakeSettingsService(), schedulerService: new TimeoutSchedulerAdapter(), pouilleuxSaveService,
}));
beforeEach(() => {
    vi.useFakeTimers();
    audioService = fakeAudioService();
    pouilleuxSaveService = fakePouilleuxSaveService();
    store = newStore();
});
afterEach(() => {
    vi.useRealTimers();
});

const game = () => store.getValues("/game");
const draw = (index: number) => store.when({name: "drawRequested", payload: index, statePath: gamePath});
// a game with known hands; the other cards of the 51 are laid down as pairs by the first seat
const known = (hands: string[][], isSolo = true): SavedPouilleuxGame => {
    const held = new Set(hands.flat());
    const laid = createDeck(52).filter(card => card !== "JC" && !held.has(card));
    return {
        game: {hands, pairs: hands.map((_, seat) => seat === 0 ? laid : []), turn: 0, lastDraw: null, loser: null, seed: 1, draws: 0} as SavedPouilleuxGame["game"],
        isSolo, playerNames: hands.map(() => null), moveCount: 2,
    };
};
const resume = async (saved: SavedPouilleuxGame) => {
    pouilleuxSaveService.save({players: saved.isSolo ? "solo" : saved.playerNames.length}, saved);
    store = newStore();
    if (!saved.isSolo) await store.when({name: "setPlayersRequested", payload: saved.playerNames.length, statePath: setupPath});
    await store.when({name: "resumeRequested", statePath: []});
};

describe("pouilleux", () => {
    it("deals the 51 cards to the player and to the computer, their pairs laid down", async () => {
        await store.when({name: "startGameRequested", statePath: setupPath});
        await vi.advanceTimersByTimeAsync(0);
        const counts = game().handCounts();
        const pairs = game().pairCounts();
        expect(counts[0] + counts[1] + 2 * (pairs[0] + pairs[1])).toBe(51);
        expect(game().target()).toBe(1);
    });

    it("draws a card of the computer, lays the pair down, then the computer draws from the player", async () => {
        await resume(known([["7S", "KH", "2D"], ["7C", "JS", "QS"]]));
        await draw(0);
        expect(game().pairCounts()[0]).toBeGreaterThan(0);
        expect(game().lastDraw()).toEqual({from: 1, by: 0, card: "7C", paired: true});
        expect(game().hand()).toEqual(expect.arrayContaining(["KH", "2D"]));
        expect(audioService.playPop).toHaveBeenCalled();
        expect(game().isComputerTurn()).toBe(true);
        // the player cannot draw during the computer's turn
        await draw(0);
        expect(game().handCounts()).toEqual([2, 2]);

        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().handCounts()[0]).toBe(1);
        expect(game().turn()).toBe(0);
    });

    it("ends with the player left with the jack of spades, and no longer offers to resume", async () => {
        await resume(known([["7S"], ["7C", "JS"]]));
        await draw(0);
        expect(game().hasGameEnded()).toBe(true);
        expect(game().loser()).toBe(1);
        expect(pouilleuxSaveService.clear).toHaveBeenLastCalledWith({players: "solo"});
        await store.when({name: "menuRequested", statePath: gamePath});
        expect(store.getValues("").canResume()).toBe(false);
    });

    it("saves after the first move only", async () => {
        await store.when({name: "startGameRequested", statePath: setupPath});
        await store.when({name: "goHomeRequested", statePath: []});
        expect(store.getValues("").canResume()).toBe(false);
        expect(pouilleuxSaveService.save).not.toHaveBeenCalled();
    });

    it("between humans, hides each hand until its player shows it", async () => {
        await resume(known([["7S", "KH"], ["7C", "2D"], ["JS", "2H"]], false));
        expect(game().isWaitingForHandover()).toBe(true);
        await draw(0);
        expect(game().handCounts()).toEqual([2, 2, 2]);

        await store.when({name: "handShown", statePath: gamePath});
        await draw(0);
        expect(game().turn()).toBe(1);
        expect(game().viewer()).toBe(1);
        expect(game().isWaitingForHandover()).toBe(true);
    });
});
