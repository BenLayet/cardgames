import {StrictMode} from "react";
import {createRoot} from "react-dom/client";

import {AppStore} from "./components/app/app.component.store.ts";
import {GAME_IDS, type GameId} from "@cardgames/game-api/games.model.ts";
import "./style/style.css";
import AppShell from "./AppShell.tsx";
import {appUpdateService, configuration} from "./configuration.tsx";
import {AppUpdateContext} from "./components/navigation/useAppUpdate.ts";
import {StopwatchContext} from "@cardgames/spider";

const store = new AppStore(configuration);
// pnpm dev, then /?game=<id>: opens a game being made, which the home page does not list yet (CONTRIBUTING.md)
if (import.meta.env.DEV) {
    const gameId = new URLSearchParams(window.location.search).get("game");
    if (gameId !== null && (GAME_IDS as readonly string[]).includes(gameId)) store.openInDevelopment(gameId as GameId);
}
const container = document.getElementById("root");

if (container) {
    const root = createRoot(container);

    root.render(
        <StrictMode>
            <AppUpdateContext value={appUpdateService}>
                <StopwatchContext value={configuration.stopwatchService}>
                    <AppShell store={store}/>
                </StopwatchContext>
            </AppUpdateContext>
        </StrictMode>,
    );
} else {
    throw new Error(
        "Root element with ID 'root' was not found in the document. Ensure there is a corresponding HTML element with the ID 'root' in your HTML file.",
    );
}
