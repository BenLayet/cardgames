import {describe, expect, it, vi} from "vitest";

import {SettingsStore} from "./settings.component.store.ts";
import {fakeAudioService, fakeSettingsService} from "@cardgames/table-kit/test/fakes.ts";

const setup = (settings = {}) => {
    const audioService = fakeAudioService();
    const settingsService = fakeSettingsService(settings);
    const languageService = {setLanguage: vi.fn()};
    const store = new SettingsStore({audioService, settingsService, languageService});
    return {audioService, settingsService, languageService, store};
};

describe("settings", () => {
    it("starts with the stored settings", () => {
        const {store} = setup({language: "en", musicVolume: 30});
        expect(store.getState().language).toBe("en");
        expect(store.getState().musicVolume).toBe(30);
        expect(store.getState().soundsVolume).toBe(50);
    });

    it("starts with the music off and the sounds in the middle", () => {
        const {store} = setup();
        expect(store.getState().musicVolume).toBe(0);
        expect(store.getState().soundsVolume).toBe(50);
    });

    it("uses French when the stored language is missing or no longer supported", () => {
        expect(setup({language: null}).store.getState().language).toBe("fr");
        expect(setup({language: "de"}).store.getState().language).toBe("fr");
    });


    it("changes the language and remembers it", () => {
        const {store, languageService, settingsService} = setup();
        store.setLanguage("en");
        expect(store.getState().language).toBe("en");
        expect(languageService.setLanguage).toHaveBeenCalledWith("en");
        expect(settingsService.load().language).toBe("en");
    });

    it("changes the music volume and remembers it", () => {
        const {store, audioService, settingsService} = setup();
        store.setMusicVolume(70);
        expect(store.getState().musicVolume).toBe(70);
        expect(audioService.setMusicVolume).toHaveBeenCalledWith(70);
        expect(settingsService.load().musicVolume).toBe(70);
    });

    it("turns the sounds off and remembers it", () => {
        const {store, audioService, settingsService} = setup();
        store.setSoundsVolume(0);
        expect(store.getState().soundsVolume).toBe(0);
        expect(audioService.setSoundsVolume).toHaveBeenCalledWith(0);
        expect(settingsService.load().soundsVolume).toBe(0);
    });
});
