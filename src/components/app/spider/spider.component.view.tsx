import type {SpiderStore} from "./spider.component.store.ts";
import {Game} from "./game/game.component.view.tsx";
import {Setup} from "../setup/setup.component.view.tsx";
import {SpiderRecords} from "./records/SpiderRecords.tsx";
import {SpiderVictory} from "./records/SpiderVictory.tsx";
import {useStore} from "../../../state/store.ts";

// onHome: back to the home page, from the setup screen; showClock: the time played shows during the game,
// as chosen in the settings
export const Spider = ({store, onHome, showClock = true}: { store: SpiderStore, onHome: () => void, showClock?: boolean }) => {
    const {isStarted, wins} = useStore(store);
    // whether a game can be resumed depends on the choices of the setup screen, the victory on the game
    useStore(store.setup);
    useStore(store.game);
    const victory = store.victory();
    // the records open from the top bar, on the menu as during the game
    const records = <SpiderRecords wins={wins} variant={store.variant()} latest={victory?.win ?? null}
                                   onClear={() => store.clearRecords()}/>;
    return (
        <main className="vstack p-1 p-sm-2 position-relative">
            {!isStarted && <Setup store={store.setup} onBack={onHome} onStart={() => store.startGame()} barActions={records}
                                  onResume={store.canResume() ? () => store.resume() : undefined}/>}
            {isStarted && <Game store={store.game} onBack={() => store.goHome()} barActions={records} showClock={showClock}
                                onPlayAgain={() => store.startGame()} onMenu={() => store.goHome()}
                                victory={victory && <SpiderVictory {...victory}/>}/>}
        </main>
    );
};
