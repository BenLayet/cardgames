import type {ComponentDef} from "@softer-components/types";

import {type Contract, uiEvents} from "./eights.component.contract";
import {eventForwarders} from "./eights.component.forwarders";
import {selectors} from "./eights.component.selectors";
import {type State, createInitialState} from "./eights.component.state";
import {stateUpdaters} from "./eights.component.updaters";
import {type Dependencies, effects} from "./eights.component.effects";
import {View} from "./eights.component.view";
import {gameDef, type GameDependencies} from "./game";
import {setupDef, type SetupDependencies} from "../setup";
import {gameDefinition} from "../../../model/games.model.ts";

export type EightsDependencies = Dependencies & GameDependencies & SetupDependencies;
export const eightsDef = (dependencies: EightsDependencies): ComponentDef<Contract, State> => ({
    initialState: createInitialState(dependencies.eightsSaveService.savedVariants()),
    selectors,
    uiEvents,
    stateUpdaters,
    eventForwarders,
    config: {
        effects: effects(dependencies),
        childrenDefs: {
            game: gameDef(dependencies),
            setup: setupDef(gameDefinition("huitAmericain"), dependencies),
        },
    },
});
export const Eights = View;
export type EightsContract = Contract;
