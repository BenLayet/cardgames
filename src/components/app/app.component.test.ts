import {describe, expect, it, vi} from "vitest";

import {AppStore} from "./app.component.store.ts";
import {fakeAudioService, fakeBattleSaveService, fakeSettingsService, fakeSpiderSaveService, fakeSpiderRecordsService, fakeClockService, fakeStopwatchService} from "../../test/fakes.ts";
import {TimeoutSchedulerAdapter} from "../../adapters/scheduler.adapter.ts";

const newApp = () => new AppStore({
    audioService: fakeAudioService(),
    settingsService: fakeSettingsService(),
    schedulerService: new TimeoutSchedulerAdapter(),
    languageService: {setLanguage: vi.fn()},
    spiderSaveService: fakeSpiderSaveService(),
    spiderRecordsService: fakeSpiderRecordsService(),
    clockService: fakeClockService(),
    stopwatchService: fakeStopwatchService(),
    battleSaveService: fakeBattleSaveService(),
});

describe("app", () => {
    it("opens on the home page", () => {
        expect(newApp().getState().page).toBe("HOME");
    });

    it("opens the setup of the chosen game, and goes back to the home page", () => {
        const app = newApp();
        app.selectGame("bataille");
        expect(app.getState().page).toBe("bataille");

        app.goHome();
        expect(app.getState().page).toBe("HOME");
    });

    it("stays on the home page when the chosen game is not playable yet", () => {
        const app = newApp();
        app.selectGame("crapette");
        expect(app.getState().page).toBe("HOME");
    });

    it("opens the spider solitaire", () => {
        const app = newApp();
        app.selectGame("spider");
        expect(app.getState().page).toBe("spider");
    });
});
