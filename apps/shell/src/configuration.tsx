import {AudioAdapter} from "./adapters/audio.adapter.ts";
import {LocalStorageSettingsAdapter} from "./adapters/settings.adapter.ts";
import {TimeoutSchedulerAdapter} from "@cardgames/table-kit/adapters/scheduler.adapter.ts";
import {I18nextLanguageAdapter} from "./adapters/language.adapter.ts";
import {LocalStorageSpiderProgressAdapter, LocalStorageSpiderRecordsAdapter, LocalStorageSpiderSaveAdapter, WorkerSpiderSolutionAdapter} from "@cardgames/spider";
import {BrowserClockAdapter} from "@cardgames/table-kit/adapters/clock.adapter.ts";
import {PageStopwatchAdapter} from "@cardgames/table-kit/adapters/stopwatch.adapter.ts";
import {LocalStorageBattleSaveAdapter} from "@cardgames/battle";
import {LocalStorageEightsSaveAdapter} from "@cardgames/eights";
import {LocalStoragePouilleuxSaveAdapter} from "@cardgames/pouilleux";
import {LocalStorageMemorySaveAdapter} from "@cardgames/memory";
// new-game:imports (pnpm new-game adds the new games above this line)
import {registerSW} from "virtual:pwa-register";
import {PwaAppUpdateAdapter} from "./adapters/app-update.adapter.ts";
import {initI18n} from "./i18n.ts";
import {toLanguage} from "@cardgames/game-api/services/language.service.ts";

const settingsService = new LocalStorageSettingsAdapter();
const audioService = new AudioAdapter();
const schedulerService = new TimeoutSchedulerAdapter();
const languageService = new I18nextLanguageAdapter();
const spiderSaveService = new LocalStorageSpiderSaveAdapter();
const battleSaveService = new LocalStorageBattleSaveAdapter();
const memorySaveService = new LocalStorageMemorySaveAdapter();
const eightsSaveService = new LocalStorageEightsSaveAdapter();
const pouilleuxSaveService = new LocalStoragePouilleuxSaveAdapter();
// new-game:services (pnpm new-game adds the new games above this line)
const spiderRecordsService = new LocalStorageSpiderRecordsAdapter();
const spiderProgressService = new LocalStorageSpiderProgressAdapter();
const spiderSolutionService = new WorkerSpiderSolutionAdapter();
const clockService = new BrowserClockAdapter();
const stopwatchService = new PageStopwatchAdapter();
// the views of the application ask it directly, outside the state of the games
export const appUpdateService = new PwaAppUpdateAdapter(registerSW);
appUpdateService.watchForeground(document);

const {musicVolume, soundsVolume, language} = settingsService.load();
audioService.setMusicVolume(musicVolume);
audioService.setSoundsVolume(soundsVolume);
void initI18n(toLanguage(language));

export const configuration = {
    audioService,
    settingsService,
    schedulerService,
    languageService,
    spiderSaveService,
    battleSaveService,
    memorySaveService,
    eightsSaveService,
    pouilleuxSaveService,
    // new-game:configuration (pnpm new-game adds the new games above this line)
    spiderRecordsService,
    spiderProgressService,
    spiderSolutionService,
    clockService,
    stopwatchService,
}
