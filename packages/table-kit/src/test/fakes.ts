import {vi} from "vitest";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import {DEFAULT_SETTINGS, type Settings, type SettingsService} from "@cardgames/game-api/services/settings.service.ts";
import type {StopwatchService} from "@cardgames/game-api/services/stopwatch.service.ts";
import type {ClockService} from "@cardgames/game-api/services/clock.service.ts";

export const fakeAudioService = () => ({
    stopAll: vi.fn(),
    playApplause: vi.fn(),
    playCrowdDisappointment: vi.fn(),
    playCardSlide: vi.fn(),
    playCheer: vi.fn(),
    playPop: vi.fn(),
    setMusicVolume: vi.fn(),
    setSoundsVolume: vi.fn(),
}) satisfies AudioService;

// Keeps the settings in memory so tests can check what was saved
export const fakeSettingsService = (initial: Partial<Settings> = {}) => {
    let settings: Settings = {...DEFAULT_SETTINGS, ...initial};
    return {
        load: () => settings,
        save: vi.fn((changes: Partial<Settings>) => {
            settings = {...settings, ...changes};
        }),
    } satisfies SettingsService;
};




// A clock that moves only when the test moves it
export const fakeClockService = (start = 1_764_000_000_000) => {
    let time = start;
    return {
        now: () => time,
        advance: (ms: number) => {
            time += ms;
        },
    } satisfies ClockService & { advance: (ms: number) => void };
};

// A stopwatch whose time the test sets: it tells whether it runs
export const fakeStopwatchService = () => {
    let elapsed = 0;
    let isRunning = false;
    return {
        start: vi.fn((elapsedMs: number) => {
            elapsed = elapsedMs;
            isRunning = true;
        }),
        pause: vi.fn(() => {
            isRunning = false;
        }),
        reset: vi.fn(() => {
            elapsed = 0;
            isRunning = false;
        }),
        elapsedMs: () => elapsed,
        isRunning: () => isRunning,
        // time played while it runs
        play: (ms: number) => {
            if (isRunning) elapsed += ms;
        },
    } satisfies StopwatchService & { isRunning: () => boolean, play: (ms: number) => void };
};

// Keeps the saved games in memory so tests can check what was saved, one for each kind of game
export const fakeVariantSaveService = <Variant, Game>(key: (variant: Variant) => string, clone = true) => {
    const saved = new Map<string, { variant: Variant, game: Game }>();
    return {
        load: (variant: Variant) => saved.get(key(variant))?.game ?? null,
        save: vi.fn((variant: Variant, game: Game) => {
            saved.set(key(variant), {variant, game: clone ? structuredClone(game) : game});
        }),
        clear: vi.fn((variant: Variant) => {
            saved.delete(key(variant));
        }),
        savedVariants: () => [...saved.values()].map(({variant}) => variant),
    };
};
