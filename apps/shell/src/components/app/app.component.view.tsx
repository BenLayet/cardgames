import type {AppStore} from "./app.component.store.ts";
import {Battle} from "@cardgames/battle/ui/battle.component.view.tsx";
import {Eights} from "@cardgames/eights/ui/eights.component.view.tsx";
import {Memory} from "@cardgames/memory/ui/memory.component.view.tsx";
import {Pouilleux} from "@cardgames/pouilleux/ui/pouilleux.component.view.tsx";
import {Settings} from "./settings/settings.component.view.tsx";
import {Spider} from "@cardgames/spider/ui/spider.component.view.tsx";
import {Home} from "./home/home.view";
import {SettingsSlot} from "@cardgames/table-kit/navigation/settings-slot.ts";
import {useStore} from "@cardgames/table-kit/state/store.ts";

export const App = ({store}: { store: AppStore }) => {
    const {page} = useStore(store);
    const goHome = () => store.goHome();
    return (
        // every page shows the settings in its bar
        <SettingsSlot.Provider value={<Settings store={store.settings}/>}>
            {page === "HOME" && <Home onGameSelected={gameId => store.selectGame(gameId)}/>}
            {page === "bataille" && <Battle store={store.battle} onHome={goHome}/>}
            {page === "huitAmericain" && <Eights store={store.eights} onHome={goHome}/>}
            {page === "memory" && <Memory store={store.memory} onHome={goHome}/>}
            {page === "pouilleux" && <Pouilleux store={store.pouilleux} onHome={goHome}/>}
            {page === "spider" && <Spider store={store.spider} onHome={goHome}/>}
        </SettingsSlot.Provider>
    );
};
