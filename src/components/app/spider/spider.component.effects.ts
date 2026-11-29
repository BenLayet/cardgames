import type {Effects} from "@softer-components/types";

import type {Contract} from "./spider.component.contract";
import type {SpiderRecordsService} from "../../../services/spider-records.service.ts";
import type {SpiderProgressService} from "../../../services/spider-progress.service.ts";
import type {AudioService} from "../../../services/audio.service.ts";
import type {ClockService} from "../../../services/clock.service.ts";
import {dayOf} from "../../../model/spider-progress.model.ts";

export type Dependencies = {
    audioService: AudioService,
    spiderRecordsService: SpiderRecordsService,
    spiderProgressService: SpiderProgressService,
    clockService: ClockService,
};
export const effects = ({audioService, spiderRecordsService, spiderProgressService, clockService}: Dependencies): Effects<Contract> => ({
    goHomeRequested: () => {
        audioService.stopAll();
    },
    winRecorded: (_, {values}) => {
        spiderRecordsService.save(values.wins());
        spiderProgressService.save(values.progress());
    },
    recordsCleared: () => spiderRecordsService.save([]),
    // the challenge of the day it is now on the device
    dailyChallengeRequested: ({dailyChallengeStarted}) => dailyChallengeStarted(dayOf(clockService.now())),
});
