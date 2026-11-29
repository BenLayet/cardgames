import {useSofter} from "@softer-components/redux-adapter";

import type {SpiderContract} from "./spider.component";
import {Game} from "./game";
import {Setup} from "../setup";
import {SpiderRecords} from "./records/SpiderRecords.tsx";
import {SpiderVictory} from "./records/SpiderVictory.tsx";
import {SpiderAchievements} from "./records/SpiderAchievements.tsx";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCalendarDay} from "@fortawesome/free-solid-svg-icons";

// showClock: the time played shows during the game, as chosen in the settings
export const View = ({path = "", showClock = true}: { path?: string, showClock?: boolean }) => {
    const [v, d, c] = useSofter<SpiderContract>(path);
    // the records open from the top bar, on the menu as during the game
    const {t} = useTranslation();
    const records = <>
        <SpiderRecords wins={v.wins} variant={v.variant} latest={v.victory?.win ?? null} onClear={() => d.recordsCleared()}/>
        <SpiderAchievements achievements={v.achievements}/>
    </>;
    // the daily challenge of the chosen numbers of cards and suits, resumed when it was started today
    const daily = <button onClick={() => d.dailyChallengeRequested()} className="btn btn-lg btn-outline-primary text-nowrap">
        <FontAwesomeIcon icon={faCalendarDay}/> {t(v.canResumeDaily ? "daily.resume" : "daily.start")}
    </button>;
    return (
        <main className="vstack p-1 p-sm-2 position-relative">
            {v.isStartable && <Setup path={c.setup} barActions={records} extraActions={daily}
                                     onResume={v.canResume ? () => d.resumeRequested() : undefined}/>}
            {v.isStarted && <Game path={c.game} onBack={() => d.goHomeRequested()} barActions={records} showClock={showClock}
                                  victory={v.victory && <SpiderVictory {...v.victory}/>}/>}
        </main>
    );
};
