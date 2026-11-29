import {beforeEach, describe, expect, it} from "vitest";

import {__Name__Store} from "./__folder__.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "@cardgames/table-kit/test/fakes.ts";
import {fake__Name__SaveService} from "../test/fakes.ts";
import {ROUNDS} from "../domain/__folder__.model.ts";

let saveService: ReturnType<typeof fake__Name__SaveService>;
let store: __Name__Store;
const newStore = () => new __Name__Store({audioService: fakeAudioService(), settingsService: fakeSettingsService(), __name__SaveService: saveService});
const game = () => store.game.values();

beforeEach(() => {
    saveService = fake__Name__SaveService();
    store = newStore();
});

describe("__English__", () => {
    it("deals for the players of the setup screen, and keeps nothing before the first move", () => {
        store.startGame();
        expect(game().seatCount).toBe(2);
        expect(game().canDraw).toBe(true);
        store.goHome();
        expect(store.canResume()).toBe(false);
        expect(saveService.save).not.toHaveBeenCalled();
    });

    it("saves after each move, and resumes the game in place", () => {
        store.startGame();
        store.game.draw();
        expect(saveService.save).toHaveBeenCalledTimes(1);
        store.goHome();
        expect(store.canResume()).toBe(true);

        store = newStore();
        store.resume();
        expect(game().isRestored).toBe(true);
        expect(game().turn).toBe(1);
    });

    it("ends after the last round, and no longer offers to resume", () => {
        store.startGame();
        for (let move = 0; move < ROUNDS * 2; move++) store.game.draw();
        expect(game().hasGameEnded).toBe(true);
        expect(game().winners.length).toBeGreaterThan(0);
        expect(saveService.clear).toHaveBeenCalled();
        store.goHome();
        expect(store.canResume()).toBe(false);
    });
});
