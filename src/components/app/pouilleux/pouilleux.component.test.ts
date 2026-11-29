import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {initTestStore, type TestStore} from "@softer-components/test-utilities";

import {pouilleuxDef, type PouilleuxContract} from "./pouilleux.component.ts";
import {fakeAudioService, fakePouilleuxSaveService, fakeSettingsService} from "../../../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "../../../adapters/scheduler.adapter.ts";
import {COMPUTER_DELAY_MS} from "./game/game.component.effects.ts";
import type {SavedPouilleuxGame} from "../../../services/pouilleux-save.service.ts";
import {createDeck} from "../../../model/deck.model.ts";
import type {SeatKind} from "../../../model/games.model.ts";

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
const touch = (card: string) => store.when({name: "cardSelected", payload: card, statePath: gamePath});
const pair = (a: string, b: string) => store.when({name: "pairRequested", payload: [a, b], statePath: gamePath});
const endTurn = () => store.when({name: "endTurnRequested", statePath: gamePath});
// a game with known hands; the other cards of the 51 are laid down as pairs by the first seat
const known = (hands: string[][], seats: SeatKind[] = ["human", "computer"]): SavedPouilleuxGame => {
    const held = new Set(hands.flat());
    const laid = createDeck(52).filter(card => card !== "JC" && !held.has(card));
    return {
        game: {hands, pairs: hands.map((_, seat) => seat === 0 ? laid : []), turn: 0, hasDrawn: false, lastDraw: null, loser: null, seed: 1, draws: 0} as SavedPouilleuxGame["game"],
        seats, playerNames: hands.map(() => null), moveCount: 2,
    };
};
const resume = async (saved: SavedPouilleuxGame) => {
    pouilleuxSaveService.save({seats: saved.seats}, saved);
    store = newStore();
    await store.when({name: "setSeatCountRequested", payload: saved.seats.length, statePath: setupPath});
    for (let seat = 1; seat < saved.seats.length; seat++) {
        if (saved.seats[seat] === "human") await store.when({name: "toggleSeatRequested", payload: seat, statePath: setupPath});
    }
    await store.when({name: "resumeRequested", statePath: []});
};

describe("pouilleux", () => {
    it("deals the 51 cards to the player and two computers by default, no pair laid down", async () => {
        await store.when({name: "startGameRequested", statePath: setupPath});
        await vi.advanceTimersByTimeAsync(0);
        expect(game().seats()).toEqual(["human", "computer", "computer"]);
        const counts = game().handCounts();
        expect(counts.reduce((sum, count) => sum + count, 0)).toBe(51);
        expect(game().pairCounts()).toEqual([0, 0, 0]);
        expect(game().target()).toBe(1);
        expect(game().canDraw()).toBe(true);
    });

    it("draws a card of the computer, keeps it in the hand, lays the pair the player makes, then ends the turn", async () => {
        await resume(known([["7S", "KH", "2D"], ["7C", "JS", "QS"]]));
        const pairsBefore = game().pairCounts()[0];
        await draw(0);
        expect(game().pairCounts()[0]).toBe(pairsBefore);
        expect(game().hand()).toEqual(["2D", "7S", "7C", "KH"]);
        expect(game().lastDraw()).toEqual({from: 1, by: 0, card: "7C"});
        expect(audioService.playCardSlide).toHaveBeenCalled();
        // a second draw is refused
        await draw(0);
        expect(game().handCounts()).toEqual([4, 2]);

        // two cards that do not make a pair
        await touch("7S");
        await touch("KH");
        expect(game().isNotAPair()).toBe(true);
        expect(game().selected()).toBe("KH");
        await pair("7S", "KH");
        expect(game().handCounts()).toEqual([4, 2]);

        await pair("7S", "7C");
        expect(game().handCounts()).toEqual([2, 2]);
        expect(game().selected()).toBeNull();
        expect(audioService.playPop).toHaveBeenCalled();
        expect(game().isComputerTurn()).toBe(false);

        await endTurn();
        expect(game().isComputerTurn()).toBe(true);
        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().handCounts()[0]).toBe(1);
        // the computer ends its turn on its own
        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().turn()).toBe(0);
    });

    it("ends with the computer left with the jack of spades, and no longer offers to resume", async () => {
        await resume(known([["7S"], ["7C", "JS"]]));
        await draw(0);
        expect(game().hasGameEnded()).toBe(false);
        await pair("7S", "7C");
        expect(game().hasGameEnded()).toBe(true);
        expect(game().loser()).toBe(1);
        expect(pouilleuxSaveService.clear).toHaveBeenLastCalledWith({seats: ["human", "computer"]});
        await store.when({name: "menuRequested", statePath: gamePath});
        expect(store.getValues("").canResume()).toBe(false);
    });

    it("saves after the first move only", async () => {
        await store.when({name: "startGameRequested", statePath: setupPath});
        await store.when({name: "goHomeRequested", statePath: []});
        expect(store.getValues("").canResume()).toBe(false);
        expect(pouilleuxSaveService.save).not.toHaveBeenCalled();
    });

    it("between humans, hides each hand until its player shows it, the computer playing between them", async () => {
        await resume(known([["7S", "KH"], ["7C", "2D"], ["JS", "2H"]], ["human", "human", "computer"]));
        expect(game().isWaitingForHandover()).toBe(true);
        await draw(0);
        expect(game().handCounts()).toEqual([2, 2, 2]);

        await store.when({name: "handShown", statePath: gamePath});
        await draw(0);
        await endTurn();
        expect(game().turn()).toBe(1);
        expect(game().viewer()).toBe(1);
        expect(game().isWaitingForHandover()).toBe(true);
        await store.when({name: "handShown", statePath: gamePath});
        await draw(0);
        await endTurn();
        // the computer plays, the hand of the next human stays hidden
        expect(game().isComputerTurn()).toBe(true);
        expect(game().viewer()).toBe(0);
        expect(game().isHandVisible()).toBe(false);
        expect(game().isWaitingForHandover()).toBe(false);
    });
});
