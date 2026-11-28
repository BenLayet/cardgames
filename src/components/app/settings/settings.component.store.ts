import {Store} from "../../../state/store.ts";
import type {AudioService} from "../../../services/audio.service.ts";
import type {SettingsService} from "../../../services/settings.service.ts";
import {type Language, type LanguageService, toLanguage} from "../../../services/language.service.ts";

export type SettingsDependencies = {
    audioService: AudioService,
    settingsService: SettingsService,
    languageService: LanguageService,
};

export type SettingsState = {
    language: Language,
    musicVolume: number,
    soundsVolume: number,
    showClock: boolean,
};

// The settings of the whole application: each change applies at once and is remembered
export class SettingsStore extends Store<SettingsState> {
    private readonly deps: SettingsDependencies;

    constructor(deps: SettingsDependencies) {
        const {language, musicVolume, soundsVolume, showClock} = deps.settingsService.load();
        super({language: toLanguage(language), musicVolume, soundsVolume, showClock});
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

    // the clock of Spider keeps counting for the records when it is hidden
    setShowClock(showClock: boolean) {
        this.setState(state => ({...state, showClock}));
        this.deps.settingsService.save({showClock});
    }
}
