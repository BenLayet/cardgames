import {useContext, useEffect, useState} from "react";
import {useTranslation} from "react-i18next";

import {StopwatchContext} from "./stopwatch-context.ts";
import {formatDuration} from "../../../../model/spider-records.model.ts";

const TICK_MS = 1000;

// The time played, drawn again each second on its own, without the rest of the table
export const SpiderClock = () => {
    const stopwatch = useContext(StopwatchContext);
    const {t} = useTranslation();
    const [elapsedMs, setElapsedMs] = useState(() => stopwatch?.elapsedMs() ?? 0);
    useEffect(() => {
        if (!stopwatch) return;
        const tick = () => setElapsedMs(stopwatch.elapsedMs());
        const interval = setInterval(tick, TICK_MS);
        return () => clearInterval(interval);
    }, [stopwatch]);
    if (!stopwatch) return null;
    return <time className="spider-clock" aria-label={t("clock", {time: formatDuration(elapsedMs)})}>{formatDuration(elapsedMs)}</time>;
};
