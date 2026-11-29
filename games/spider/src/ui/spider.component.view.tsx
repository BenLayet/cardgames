import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCalendarDay} from "@fortawesome/free-solid-svg-icons";

import type {SpiderStore} from "./spider.component.store.ts";
import {Game} from "./game/game.component.view.tsx";
import {Setup} from "@cardgames/table-kit/setup/setup.component.view.tsx";
import {SpiderRecords} from "./records/SpiderRecords.tsx";
import {SpiderVictory} from "./records/SpiderVictory.tsx";
import {SpiderAchievements} from "./records/SpiderAchievements.tsx";
import {useStore} from "@cardgames/table-kit/state/store.ts";

// onHome: back to the home page, from the setup screen
export const Spider = ({store, onHome}: { store: SpiderStore, onHome: () => void }) => {
    const {isStarted, wins, progress} = useStore(store);
    // what can be resumed depends on the choices of the setup screen, the victory on the game
    useStore(store.setup);
    useStore(store.game);
    const {t} = useTranslation();
    const victory = store.victory();
    // the records open from the top bar, on the menu as during the game
    const records = <>
        <SpiderRecords wins={wins} variant={store.variant()} latest={victory?.win ?? null} onClear={() => store.clearRecords()}/>
        <SpiderAchievements achievements={progress.achievements}/>
    </>;
    // the daily challenge of the chosen numbers of cards and suits, resumed when it was started today
    const daily = <button onClick={() => store.dailyChallenge()} className="btn btn-lg btn-outline-primary text-nowrap">
        <FontAwesomeIcon icon={faCalendarDay}/> {t(store.canResumeDaily() ? "daily.resume" : "daily.start")}
    </button>;
    return (
        <main className="vstack p-1 p-sm-2 position-relative">
            {!isStarted && <Setup store={store.setup} onBack={onHome} onStart={() => store.startGame()} barActions={records} extraActions={daily}
                                  onResume={store.canResume() ? () => store.resume() : undefined}/>}
            {isStarted && <Game store={store.game} onBack={() => store.goHome()} barActions={records} showClock={store.showClock()}
                                onPlayAgain={() => store.playAgain()} onMenu={() => store.goHome()}
                                victory={victory && <SpiderVictory {...victory}/>}/>}
        </main>
    );
};
