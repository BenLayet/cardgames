import type {AppStore} from "./app.component.store.ts";
import {Battle} from "@cardgames/battle";
import {Eights} from "@cardgames/eights";
import {Memory} from "@cardgames/memory";
import {Pouilleux} from "@cardgames/pouilleux";
import {Settings} from "./settings/settings.component.view.tsx";
import {Spider} from "@cardgames/spider";
import {Home} from "./home/home.view";
// new-game:imports (pnpm new-game adds the new games above this line)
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
            {/* new-game:screens (pnpm new-game adds the new games above this line) */}
        </SettingsSlot.Provider>
    );
};
