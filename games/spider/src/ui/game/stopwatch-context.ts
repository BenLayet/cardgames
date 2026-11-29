import {createContext} from "react";

import type {StopwatchService} from "@cardgames/game-api/services/stopwatch.service.ts";

// Given by the application (main.tsx), so that the clock on screen reads the time played;
// views rendered without it, as in tests, show no clock
export const StopwatchContext = createContext<StopwatchService | null>(null);
