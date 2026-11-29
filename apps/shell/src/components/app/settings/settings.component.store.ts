import {Store} from "@cardgames/table-kit/state/store.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {SettingsService} from "@cardgames/game-api/services/settings.service.ts";
import {type Language, LANGUAGES, type LanguageService, toLanguage} from "@cardgames/game-api/services/language.service.ts";

export type SettingsDependencies = {
    audioService: AudioService,
    settingsService: SettingsService,
    languageService: LanguageService,
};

export type SettingsState = {
    language: Language,
    languages: readonly Language[],
    musicVolume: number,
    soundsVolume: number,
};

// The settings of the whole application: each change applies at once and is remembered
export class SettingsStore extends Store<SettingsState> {
    private readonly deps: SettingsDependencies;

    constructor(deps: SettingsDependencies) {
        const {language, musicVolume, soundsVolume} = deps.settingsService.load();
        super({language: toLanguage(language), languages: LANGUAGES, musicVolume, soundsVolume});
        this.deps = deps;
    }

    setLanguage(language: Language) {
        this.setState(state => ({...state, language}));
        this.deps.languageService.setLanguage(language);
        this.deps.settingsService.save({language});
    }

    setMusicVolume(musicVolume: number) {
        this.setState(state => ({...state, musicVolume}));
        this.deps.audioService.setMusicVolume(musicVolume);
        this.deps.settingsService.save({musicVolume});
    }

    setSoundsVolume(soundsVolume: number) {
        this.setState(state => ({...state, soundsVolume}));
        this.deps.audioService.setSoundsVolume(soundsVolume);
        this.deps.settingsService.save({soundsVolume});
    }
}
