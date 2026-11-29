import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {AppStore} from "./app.component.store.ts";
import {fakeAudioService, fakeBattleSaveService, fakeMemorySaveService, fakeEightsSaveService, fakePouilleuxSaveService, fakeSettingsService, fakeSpiderSaveService, fakeSpiderRecordsService, fakeSpiderProgressService, fakeClockService, fakeStopwatchService} from "../../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "../../adapters/scheduler.adapter.ts";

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
        stopwatchService: fakeStopwatchService(),
        battleSaveService: fakeBattleSaveService(),
        memorySaveService: fakeMemorySaveService(),
        eightsSaveService: fakeEightsSaveService(),
        pouilleuxSaveService: fakePouilleuxSaveService(),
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

    it("opens the spider solitaire and goes back to the home page", () => {
        store.selectGame("spider");
        expect(store.getState().page).toBe("spider");

        store.goHome();
        expect(store.getState().page).toBe("HOME");
    });
});
