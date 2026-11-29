import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {PouilleuxStore} from "./pouilleux.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "@cardgames/table-kit/test/fakes.ts";
import {fakePouilleuxSaveService} from "../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "@cardgames/table-kit/adapters/scheduler.adapter.ts";
import {COMPUTER_DELAY_MS} from "./game/game.component.store.ts";
import type {SavedPouilleuxGame} from "../domain/pouilleux-save.service.ts";
import {type Card, createDeck} from "@cardgames/game-api/deck.model.ts";
import type {SeatKind} from "@cardgames/game-api/games.model.ts";


let audioService: ReturnType<typeof fakeAudioService>;
let pouilleuxSaveService: ReturnType<typeof fakePouilleuxSaveService>;
let store: PouilleuxStore;

const newStore = () => new PouilleuxStore({
    audioService, settingsService: fakeSettingsService(), schedulerService: new TimeoutSchedulerAdapter(), pouilleuxSaveService,
});
beforeEach(() => {
    vi.useFakeTimers();
    audioService = fakeAudioService();
    pouilleuxSaveService = fakePouilleuxSaveService();
    store = newStore();
});
afterEach(() => {
    vi.useRealTimers();
});

const game = () => store.game.values();
const draw = (index: number) => store.game.draw(index);
const touch = (card: Card) => store.game.selectCard(card);
const pair = (a: Card, b: Card) => store.game.layPair(a, b);
const endTurn = () => store.game.endTurn();
// a game with known hands; the other cards of the 51 are laid down as pairs by the first seat
const known = (hands: string[][], seats: SeatKind[] = ["human", "computer"]): SavedPouilleuxGame => {
    const held = new Set(hands.flat());
    const laid = createDeck(52).filter(card => card !== "JC" && !held.has(card));
    return {
        game: {hands, pairs: hands.map((_, seat) => seat === 0 ? laid : []), turn: 0, hasDrawn: false, lastDraw: null, loser: null, seed: 1, draws: 0} as SavedPouilleuxGame["game"],
        seats, playerNames: hands.map(() => null), moveCount: 2,
    };
};
const resume = (saved: SavedPouilleuxGame) => {
    pouilleuxSaveService.save({seats: saved.seats}, saved);
    store = newStore();
    store.setup.setSeatCount(saved.seats.length);
    for (let seat = 1; seat < saved.seats.length; seat++) {
        if (saved.seats[seat] === "human") store.setup.toggleSeat(seat);
    }
    store.resume();
};

describe("pouilleux", () => {
    it("deals the 51 cards to the player and two computers by default, no pair laid down", async () => {
        store.startGame();
        await vi.advanceTimersByTimeAsync(0);
        expect(game().seats).toEqual(["human", "computer", "computer"]);
        const counts = game().handCounts;
        expect(counts.reduce((sum, count) => sum + count, 0)).toBe(51);
        expect(game().pairCounts).toEqual([0, 0, 0]);
        expect(game().target).toBe(1);
        expect(game().canDraw).toBe(true);
    });

    it("draws a card of the computer, keeps it in the hand, lays the pair the player makes, then ends the turn", async () => {
        resume(known([["7S", "KH", "2D"], ["7C", "JS", "QS"]]));
        const pairsBefore = game().pairCounts[0];
        draw(0);
        expect(game().pairCounts[0]).toBe(pairsBefore);
        expect(game().hand).toEqual(["2D", "7S", "7C", "KH"]);
        expect(game().lastDraw).toEqual({from: 1, by: 0, card: "7C"});
        expect(audioService.playCardSlide).toHaveBeenCalled();
        // a second draw is refused
        draw(0);
        expect(game().handCounts).toEqual([4, 2]);

        // two cards that do not make a pair
        touch("7S");
        touch("KH");
        expect(game().isNotAPair).toBe(true);
        expect(game().selected).toBe("KH");
        pair("7S", "KH");
        expect(game().handCounts).toEqual([4, 2]);

        pair("7S", "7C");
        expect(game().handCounts).toEqual([2, 2]);
        expect(game().selected).toBeNull();
        expect(audioService.playPop).toHaveBeenCalled();
        expect(game().isComputerTurn).toBe(false);

        endTurn();
        expect(game().isComputerTurn).toBe(true);
        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().handCounts[0]).toBe(1);
        // the computer ends its turn on its own
        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().turn).toBe(0);
    });

    it("ends with the computer left with the jack of spades, and no longer offers to resume", () => {
        resume(known([["7S"], ["7C", "JS"]]));
        draw(0);
        expect(game().hasGameEnded).toBe(false);
        pair("7S", "7C");
        expect(game().hasGameEnded).toBe(true);
        expect(game().loser).toBe(1);
        expect(pouilleuxSaveService.clear).toHaveBeenLastCalledWith({seats: ["human", "computer"]});
        store.goHome();
        expect(store.canResume()).toBe(false);
    });

    it("saves after the first move only", () => {
        store.startGame();
        store.goHome();
        expect(store.canResume()).toBe(false);
        expect(pouilleuxSaveService.save).not.toHaveBeenCalled();
    });

    it("between humans, hides each hand until its player shows it, the computer playing between them", () => {
        resume(known([["7S", "KH"], ["7C", "2D"], ["JS", "2H"]], ["human", "human", "computer"]));
        expect(game().isWaitingForHandover).toBe(true);
        draw(0);
        expect(game().handCounts).toEqual([2, 2, 2]);

        store.game.showHand();
        draw(0);
        endTurn();
        expect(game().turn).toBe(1);
        expect(game().viewer).toBe(1);
        expect(game().isWaitingForHandover).toBe(true);
        store.game.showHand();
        draw(0);
        endTurn();
        // the computer plays, the hand of the next human stays hidden
        expect(game().isComputerTurn).toBe(true);
        expect(game().viewer).toBe(0);
        expect(game().isHandVisible).toBe(false);
        expect(game().isWaitingForHandover).toBe(false);
    });
});
