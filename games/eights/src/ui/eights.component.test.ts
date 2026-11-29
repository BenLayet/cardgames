import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {EightsStore} from "./eights.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "@cardgames/table-kit/test/fakes.ts";
import {fakeEightsSaveService} from "../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "@cardgames/table-kit/adapters/scheduler.adapter.ts";
import {COMPUTER_DELAY_MS} from "./game/game.component.store.ts";
import {isEight} from "../domain/eights.model.ts";
import type {SavedEightsGame} from "../domain/eights-save.service.ts";


let audioService: ReturnType<typeof fakeAudioService>;
let eightsSaveService: ReturnType<typeof fakeEightsSaveService>;
let store: EightsStore;

beforeEach(() => {
    vi.useFakeTimers();
    audioService = fakeAudioService();
    eightsSaveService = fakeEightsSaveService();
    store = new EightsStore({
        audioService, settingsService: fakeSettingsService(),
        schedulerService: new TimeoutSchedulerAdapter(), eightsSaveService,
    });
});
afterEach(() => {
    vi.useRealTimers();
});

const game = () => store.game.values();
const start = (humans = 1) => {
    if (humans > 1) store.setup.setPlayers(humans);
    store.startGame();
};
// the human's first move: a card that is not an eight, an eight naming hearts, or a draw
const playSomething = () => {
    const card = game().playableCards.at(0);
    if (card === undefined) store.game.draw();
    else store.game.playCard(card, isEight(card) ? "H" : undefined);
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
const resume = (saved: SavedEightsGame) => {
    eightsSaveService.save({players: saved.isSolo ? "solo" : saved.playerNames.length}, saved);
    store = new EightsStore({audioService, settingsService: fakeSettingsService(), schedulerService: new TimeoutSchedulerAdapter(), eightsSaveService});
    if (!saved.isSolo) store.setup.setPlayers(saved.playerNames.length);
    store.resume();
};

describe("huit américain", () => {
    it("deals 7 cards to the player and to the computer", () => {
        start();
        expect(game().isSolo).toBe(true);
        expect(game().hand).toHaveLength(7);
        expect(game().handCounts).toEqual([7, 7]);
        expect(game().isHandVisible).toBe(true);
    });

    it("lays a card of the player, then the computer answers after a while", async () => {
        resume(known([["9H", "KC"], ["2H", "QS", "JD"]]));
        store.game.playCard("KC");
        expect(game().handCounts).toEqual([2, 3]);

        store.game.playCard("9H");
        expect(game().handCounts).toEqual([1, 3]);
        expect(game().isComputerTurn).toBe(true);
        // the player cannot play during the computer's turn
        expect(game().playableCards).toEqual([]);

        await vi.advanceTimersByTimeAsync(COMPUTER_DELAY_MS);
        expect(game().handCounts).toEqual([1, 2]);
        expect(game().topCard).toBe("2H");
        expect(game().turn).toBe(0);
    });

    it("names the suit with an eight", () => {
        resume(known([["8C", "KC"], ["2H"]]));
        store.game.playCard("8C");
        expect(game().handCounts).toEqual([2, 1]);

        store.game.playCard("8C", "D");
        expect(game().suit).toBe("D");
        expect(game().isSuitNamed).toBe(true);
    });

    it("draws only without a card to lay; a card drawn that cannot be laid ends the turn", () => {
        resume(known([["9H", "QC"], ["2H"]]));
        expect(game().canDraw).toBe(false);
        store.game.draw();
        expect(game().handCounts).toEqual([2, 1]);

        resume(known([["KC", "QC"], ["2H"]]));
        expect(game().canDraw).toBe(true);
        // the next card of the stock is the ace of clubs
        store.game.draw();
        expect(game().handCounts).toEqual([3, 1]);
        expect(game().turn).toBe(1);
    });

    it("is won by the first player without any card, and no longer offers to resume it", () => {
        resume(known([["9H"], ["2C", "3C"]]));
        store.game.playCard("9H");

        expect(game().hasGameEnded).toBe(true);
        expect(game().winner).toBe(0);
        expect(audioService.playApplause).toHaveBeenCalled();
        expect(eightsSaveService.clear).toHaveBeenLastCalledWith({players: "solo"});
        store.goHome();
        expect(store.canResume()).toBe(false);
    });

    it("saves after the first move only, and resumes the game as it was", () => {
        start();
        store.goHome();
        expect(store.canResume()).toBe(false);

        store.startGame();
        playSomething();
        const hand = game().hand;
        store.goHome();
        expect(store.canResume()).toBe(true);

        store.resume();
        expect(game().hand).toEqual(hand);
        expect(game().isRestored).toBe(true);
    });

    it("between humans, hides each hand until its player shows it", () => {
        start(3);
        expect(game().handCounts).toEqual([5, 5, 5]);
        expect(game().isWaitingForHandover).toBe(true);
        expect(game().isHandVisible).toBe(false);
        expect(game().playableCards).toEqual([]);

        store.game.showHand();
        expect(game().isHandVisible).toBe(true);
        playSomething();
        if (game().turn === 1) {
            expect(game().viewer).toBe(1);
            expect(game().isWaitingForHandover).toBe(true);
        }
    });
});
