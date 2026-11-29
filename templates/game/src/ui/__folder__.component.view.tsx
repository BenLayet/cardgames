import {useTranslation} from "react-i18next";

import type {__Name__Store} from "./__folder__.component.store.ts";
import {Game} from "./game/game.component.view.tsx";
import {AppBar} from "@cardgames/table-kit/navigation/AppBar.tsx";
import {Setup} from "@cardgames/table-kit/setup/setup.component.view.tsx";
import {useStore} from "@cardgames/table-kit/state/store.ts";

// onHome: back to the home page, from the setup screen.
// Resume is the main action when a game of the chosen kind is saved (CLAUDE.md §2).
// Once the rules are written in the translations ("rules.__id__") and the game is in GAMES_WITH_RULES
// (packages/table-kit/src/navigation/rules.ts), give rulesOf="__id__" to the bar.
export const __Name__ = ({store, onHome}: { store: __Name__Store, onHome: () => void }) => {
    const {isStarted} = useStore(store);
    // whether a game can be resumed depends on the choices of the setup screen
    useStore(store.setup);
    const {t} = useTranslation();
    return (
        <main className="vstack p-2 justify-content-between position-relative">
            {!isStarted && <Setup store={store.setup} onBack={onHome} onStart={() => store.startGame()}
                                  onResume={store.canResume() ? () => store.resume() : undefined}/>}
            {isStarted && <AppBar title={t("games.__id__")} level={2} onBack={() => store.goHome()}/>}
            {isStarted && <Game store={store.game} onPlayAgain={() => store.playAgain()} onMenu={() => store.goHome()}/>}
        </main>
    );
};
