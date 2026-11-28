import {describe, expect, it, vi} from "vitest";

import {SettingsStore} from "./settings.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "../../../test/fakes.ts";

const setup = (settings = {}) => {
    const audioService = fakeAudioService();
    const settingsService = fakeSettingsService(settings);
    const languageService = {setLanguage: vi.fn()};
    const store = new SettingsStore({audioService, settingsService, languageService});
    return {audioService, settingsService, languageService, store, values: () => store.getState()};
};

describe("settings", () => {
    it("starts with the stored settings", () => {
        const {values} = setup({language: "en", musicVolume: 30});
        expect(values().language).toBe("en");
        expect(values().musicVolume).toBe(30);
        expect(values().soundsVolume).toBe(50);
    });

    it("starts with the music off and the sounds in the middle", () => {
        const {values} = setup();
        expect(values().musicVolume).toBe(0);
        expect(values().soundsVolume).toBe(50);
    });

    it("uses French when the stored language is missing or no longer supported", () => {
        expect(setup({language: null}).values().language).toBe("fr");
        expect(setup({language: "de"}).values().language).toBe("fr");
    });

    it("changes the language and remembers it", () => {
        const {store, values, languageService, settingsService} = setup();
        store.setLanguage("en");
        expect(values().language).toBe("en");
        expect(languageService.setLanguage).toHaveBeenCalledWith("en");
        expect(settingsService.load().language).toBe("en");
    });

    it("changes the music volume and remembers it", () => {
        const {store, values, audioService, settingsService} = setup();
        store.setMusicVolume(70);
        expect(values().musicVolume).toBe(70);
        expect(audioService.setMusicVolume).toHaveBeenCalledWith(70);
        expect(settingsService.load().musicVolume).toBe(70);
    });

    it("turns the sounds off and remembers it", () => {
        const {store, values, audioService, settingsService} = setup();
        store.setSoundsVolume(0);
        expect(values().soundsVolume).toBe(0);
        expect(audioService.setSoundsVolume).toHaveBeenCalledWith(0);
        expect(settingsService.load().soundsVolume).toBe(0);
    });

    it("shows the clock of Spider at first, hides it and remembers it", () => {
        const {store, values, settingsService} = setup();
        expect(values().showClock).toBe(true);

        store.setShowClock(false);

        expect(values().showClock).toBe(false);
        expect(settingsService.load().showClock).toBe(false);
        expect(setup({showClock: false}).values().showClock).toBe(false);
    });
});
