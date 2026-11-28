import {StrictMode} from "react";
import {createRoot} from "react-dom/client";

import {AppStore} from "./components/app/app.component.store.ts";
import "./style/style.css";
import AppShell from "./AppShell.tsx";
import {appUpdateService, configuration} from "./configuration.tsx";
import {AppUpdateContext} from "./components/navigation/useAppUpdate.ts";
import {StopwatchContext} from "./components/app/spider/game/stopwatch-context.ts";

const store = new AppStore(configuration);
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
