import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {initTestStore, type TestStore} from "@softer-components/test-utilities";

import {eightsDef, type EightsContract} from "./eights.component.ts";
import {fakeAudioService, fakeEightsSaveService, fakeSettingsService} from "../../../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "../../../adapters/scheduler.adapter.ts";
import {COMPUTER_DELAY_MS} from "./game/game.component.effects.ts";
import {isEight} from "../../../model/eights.model.ts";
import type {SavedEightsGame} from "../../../services/eights-save.service.ts";

const setupPath: [string, string][] = [["setup", "0"]];
const gamePath: [string, string][] = [["game", "0"]];

let audioService: ReturnType<typeof fakeAudioService>;
let eightsSaveService: ReturnType<typeof fakeEightsSaveService>;
let store: TestStore<EightsContract>;

beforeEach(() => {
    vi.useFakeTimers();
    audioService = fakeAudioService();
    eightsSaveService = fakeEightsSaveService();
    store = initTestStore(eightsDef({
        audioService, settingsService: fakeSettingsService(),
        schedulerService: new TimeoutSchedulerAdapter(), eightsSaveService,
    }));
});
afterEach(() => {
    vi.useRealTimers();
});

const game = () => store.getValues("/game");
const start = async (humans = 1) => {
    if (humans > 1) await store.when({name: "setPlayersRequested", payload: humans, statePath: setupPath});
    await store.when({name: "startGameRequested", statePath: setupPath});
};
// the human's first move: a card that is not an eight, an eight naming hearts, or a draw
const playSomething = async () => {
    const card = game().playableCards().at(0);
    if (card === undefined) await store.when({name: "drawRequested", statePath: gamePath});
    else await store.when({name: "playRequested", payload: isEight(card) ? {card, suit: "H"} : {card}, statePath: gamePath});
};
// a known game between two seats: the human holds the 9 of hearts and the king of clubs, on the 5 of hearts
const known = (hands: string[][], turn = 0): SavedEightsGame => {
    const used = new Set([...hands.flat(), "5H"]);
    const stock = ["S", "H", "D", "C"].flatMap(suit => ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"].map(rank => rank + suit))
        .filter(card => !used.has(card));
    return {
        game: {hands, stock, discard: ["5H"], suit: "H", turn, drawn: null, winner: null, seed: 1, reshuffles: 0} as SavedEightsGame["game"],
        isSolo: true, playerNames: [null, null], moveCount: 3,
    };
};
const resume = async (saved: SavedEightsGame) => {
    eightsSaveService.save({players: saved.isSolo ? "solo" : saved.playerNames.length}, saved);
    store = initTestStore(eightsDef({audioService, settingsService: fakeSettingsService(), schedulerService: new TimeoutSchedulerAdapter(), eightsSaveService}));
    if (!saved.isSolo) await store.when({name: "setPlayersRequested", payload: saved.playerNames.length, statePath: setupPath});
    await store.when({name: "resumeRequested", statePath: []});
};

describe("huit américain", () => {
    it("deals 7 cards to the player and to the computer", async () => {
        await start();
        expect(game().isSolo()).toBe(true);
        expect(game().hand()).toHaveLength(7);
        expect(game().handCounts()).toEqual([7, 7]);
        expect(game().isHandVisible()).toBe(true);
    });

    it("lays a card of the player, then the computer answers after a while", async () => {
        await resume(known([["9H", "KC"], ["2H", "QS", "JD"]]));
        await store.when({name: "playRequested", payload: {card: "KC"}, statePath: gamePath});
        expect(game().handCounts()).toEqual([2, 3]);

        await store.when({name: "playRequested", payload: {card: "9H"}, statePath: gamePath});
        expect(game().handCounts()).toEqual([1, 3]);
        expect(game().isComputerTurn()).toBe(true);
        // the player cannot play during the computer's turn
        expect(game().playableCards()).toEqual([]);

        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().handCounts()).toEqual([1, 2]);
        expect(game().topCard()).toBe("2H");
        expect(game().turn()).toBe(0);
    });

    it("names the suit with an eight", async () => {
        await resume(known([["8C", "KC"], ["2H"]]));
        await store.when({name: "playRequested", payload: {card: "8C"}, statePath: gamePath});
        expect(game().handCounts()).toEqual([2, 1]);

        await store.when({name: "playRequested", payload: {card: "8C", suit: "D"}, statePath: gamePath});
        expect(game().suit()).toBe("D");
        expect(game().isSuitNamed()).toBe(true);
    });

    it("draws only without a card to lay; a card drawn that cannot be laid ends the turn", async () => {
        await resume(known([["9H", "QC"], ["2H"]]));
        expect(game().canDraw()).toBe(false);
        await store.when({name: "drawRequested", statePath: gamePath});
        expect(game().handCounts()).toEqual([2, 1]);

        await resume(known([["KC", "QC"], ["2H"]]));
        expect(game().canDraw()).toBe(true);
        // the next card of the stock is the ace of clubs
        await store.when({name: "drawRequested", statePath: gamePath});
        expect(game().handCounts()).toEqual([3, 1]);
        expect(game().turn()).toBe(1);
    });

    it("is won by the first player without any card, and no longer offers to resume it", async () => {
        await resume(known([["9H"], ["2C", "3C"]]));
        await store.when({name: "playRequested", payload: {card: "9H"}, statePath: gamePath});

        expect(game().hasGameEnded()).toBe(true);
        expect(game().winner()).toBe(0);
        expect(audioService.playApplause).toHaveBeenCalled();
        expect(eightsSaveService.clear).toHaveBeenLastCalledWith({players: "solo"});
        await store.when({name: "menuRequested", statePath: gamePath});
        expect(store.getValues("").canResume()).toBe(false);
    });

    it("saves after the first move only, and resumes the game as it was", async () => {
        await start();
        await store.when({name: "goHomeRequested", statePath: []});
        expect(store.getValues("").canResume()).toBe(false);

        await store.when({name: "startGameRequested", statePath: setupPath});
        await playSomething();
        const hand = game().hand();
        await store.when({name: "goHomeRequested", statePath: []});
        expect(store.getValues("").canResume()).toBe(true);

        await store.when({name: "resumeRequested", statePath: []});
        expect(game().hand()).toEqual(hand);
        expect(game().isRestored()).toBe(true);
    });

    it("between humans, hides each hand until its player shows it", async () => {
        await start(3);
        expect(game().handCounts()).toEqual([5, 5, 5]);
        expect(game().isWaitingForHandover()).toBe(true);
        expect(game().isHandVisible()).toBe(false);
        expect(game().playableCards()).toEqual([]);

        await store.when({name: "handShown", statePath: gamePath});
        expect(game().isHandVisible()).toBe(true);
        await playSomething();
        if (game().turn() === 1) {
            expect(game().viewer()).toBe(1);
            expect(game().isWaitingForHandover()).toBe(true);
        }
    });
});
