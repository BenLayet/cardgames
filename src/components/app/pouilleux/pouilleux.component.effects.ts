import type {Effects} from "@softer-components/types";

import type {Contract} from "./pouilleux.component.contract";
import type {AudioService} from "../../../services/audio.service.ts";
import type {SchedulerService} from "../../../services/scheduler.service.ts";

export type Dependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
};
export const effects = ({audioService, schedulerService}: Dependencies): Effects<Contract> => ({
    // two cards that do not match may still be waiting to be turned back
    goHomeRequested: () => {
        schedulerService.cancelAll();
        audioService.stopAll();
    },
});
