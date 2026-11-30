import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {AppStore} from "./app.component.store.ts";
import {fakeAudioService, fakeSettingsService, fakeClockService, fakeStopwatchService} from "@cardgames/table-kit/test/fakes.ts";
import {fakeBattleSaveService} from "@cardgames/battle/test/fakes.ts";
import {fakeMemorySaveService} from "@cardgames/memory/test/fakes.ts";
import {fakeEightsSaveService} from "@cardgames/eights/test/fakes.ts";
import {fakePouilleuxSaveService} from "@cardgames/pouilleux/test/fakes.ts";
import {fakeSpiderSaveService, fakeSpiderRecordsService, fakeSpiderProgressService, fakeSpiderSolutionService} from "@cardgames/spider/test/fakes.ts";
// new-game:imports (pnpm new-game adds the new games above this line)
import {TimeoutSchedulerAdapter} from "@cardgames/table-kit/adapters/scheduler.adapter.ts";

let store: AppStore;

beforeEach(() => {
    vi.useFakeTimers();
    store = new AppStore({
        audioService: fakeAudioService(),
        settingsService: fakeSettingsService(),
        schedulerService: new TimeoutSchedulerAdapter(),
        languageService: {setLanguage: vi.fn()},
        spiderSaveService: fakeSpiderSaveService(),
        spiderRecordsService: fakeSpiderRecordsService(), spiderProgressService: fakeSpiderProgressService(),
        clockService: fakeClockService(),
        stopwatchService: fakeStopwatchService(), spiderSolutionService: fakeSpiderSolutionService(),
        battleSaveService: fakeBattleSaveService(),
        memorySaveService: fakeMemorySaveService(),
        eightsSaveService: fakeEightsSaveService(),
        pouilleuxSaveService: fakePouilleuxSaveService(),
        // new-game:fakes (pnpm new-game adds the new games above this line)
    });
});
afterEach(() => {
    vi.useRealTimers();
});

describe("app", () => {
    it("opens on the home page", () => {
        expect(store.getState().page).toBe("HOME");
    });

    it("opens the setup of the chosen game, and goes back to the home page", () => {
        store.selectGame("bataille");
        expect(store.getState().page).toBe("bataille");

        // the Back of the setup screen
        store.goHome();
        expect(store.getState().page).toBe("HOME");
    });

    it("stays on the home page when the chosen game is not playable yet", () => {
        store.selectGame("crapette");
        expect(store.getState().page).toBe("HOME");
    });

    it("opens a game not listed yet during development (/?game=<id>)", () => {
        store.openInDevelopment("crapette");
        expect(store.getState().page).toBe("crapette");
    });

    it("opens the spider solitaire and goes back to the home page", () => {
        store.selectGame("spider");
        expect(store.getState().page).toBe("spider");

        store.goHome();
        expect(store.getState().page).toBe("HOME");
    });
});
