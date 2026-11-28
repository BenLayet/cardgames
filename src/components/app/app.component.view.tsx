import type {AppStore} from "./app.component.store.ts";
import {Battle} from "./battle/battle.component.view.tsx";
import {Settings} from "./settings/settings.component.view.tsx";
import {Spider} from "./spider/spider.component.view.tsx";
import {Home} from "./home/home.view";
import {SettingsSlot} from "../navigation/settings-slot.ts";
import {useStore} from "../../state/store.ts";

export const App = ({store}: { store: AppStore }) => {
    const {page} = useStore(store);
    const {showClock} = useStore(store.settings);
    const goHome = () => store.goHome();
    return (
        // every page shows the settings in its bar
        <SettingsSlot.Provider value={<Settings store={store.settings}/>}>
            {page === "HOME" && <Home onGameSelected={gameId => store.selectGame(gameId)}/>}
            {page === "bataille" && <Battle store={store.battle} onHome={goHome}/>}
            {page === "spider" && <Spider store={store.spider} onHome={goHome} showClock={showClock}/>}
        </SettingsSlot.Provider>
    );
};
