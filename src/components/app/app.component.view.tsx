import {useSofter} from "@softer-components/redux-adapter";
import {useEffect} from "react";

import type {AppContract} from "./app.component";
import {Battle} from "./battle";
import {Eights} from "./eights";
import {Memory} from "./memory";
import {Pouilleux} from "./pouilleux";
import {Settings} from "./settings";
import {Spider} from "./spider";
import {Home} from "./home/home.view";
import {SettingsSlot} from "../navigation/settings-slot.ts";
import type {SettingsContract} from "./settings/settings.component.ts";

export const View = ({path = ""}) => {
    const [v, d, c] = useSofter<AppContract>(path);
    const [settings] = useSofter<SettingsContract>(c.settings);
    useEffect(() => {
        d.displayed();
    }, [d]);
    return (
        <>
            {/* every page shows the settings in its bar */}
            <SettingsSlot.Provider value={<Settings path={c.settings}/>}>
                {v.page === "HOME" && <Home onGameSelected={gameId => d.gameSelected(gameId)}/>}
                {v.page === "bataille" && <Battle path={c.battle}/>}
                {v.page === "huitAmericain" && <Eights path={c.eights}/>}
                {v.page === "memory" && <Memory path={c.memory}/>}
                {v.page === "pouilleux" && <Pouilleux path={c.pouilleux}/>}
                {v.page === "spider" && <Spider path={c.spider} showClock={settings.showClock}/>}
            </SettingsSlot.Provider>
        </>
    );
};
