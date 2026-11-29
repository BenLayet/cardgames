import {useTranslation} from "react-i18next";

import type {PouilleuxStore} from "./pouilleux.component.store.ts";
import {Game} from "./game/game.component.view.tsx";
import {AppBar} from "@cardgames/table-kit/navigation/AppBar.tsx";
import {Setup} from "@cardgames/table-kit/setup/setup.component.view.tsx";
import {useStore} from "@cardgames/table-kit/state/store.ts";

// onHome: back to the home page, from the setup screen
export const Pouilleux = ({store, onHome}: { store: PouilleuxStore, onHome: () => void }) => {
    const {isStarted} = useStore(store);
    // whether a game can be resumed depends on the choices of the setup screen
    useStore(store.setup);
    const {t} = useTranslation();
    return (
        <main className="vstack p-2 justify-content-between position-relative">
            {!isStarted && <Setup store={store.setup} onBack={onHome} onStart={() => store.startGame()}
                                  onResume={store.canResume() ? () => store.resume() : undefined}/>}
            {isStarted && <AppBar title={t("games.pouilleux")} level={2} onBack={() => store.goHome()} rulesOf="pouilleux"/>}
            {isStarted && <Game store={store.game} onPlayAgain={() => store.playAgain()} onMenu={() => store.goHome()}/>}
        </main>
    );
};
