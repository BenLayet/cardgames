import type {ClockService} from "@cardgames/game-api/services/clock.service.ts";

export class BrowserClockAdapter implements ClockService {
    now = () => Date.now();
}
