import type {ComponentDef} from "@softer-components/types";

import {type Contract, uiEvents} from "./memory.component.contract";
import {eventForwarders} from "./memory.component.forwarders";
import {selectors} from "./memory.component.selectors";
import {type State, createInitialState} from "./memory.component.state";
import {stateUpdaters} from "./memory.component.updaters";
import {type Dependencies, effects} from "./memory.component.effects";
import {View} from "./memory.component.view";
import {gameDef, type GameDependencies} from "./game";
import {setupDef, type SetupDependencies} from "../setup";
import {gameDefinition} from "../../../model/games.model.ts";

export type MemoryDependencies = Dependencies & GameDependencies & SetupDependencies;
export const memoryDef = (dependencies: MemoryDependencies): ComponentDef<Contract, State> => ({
    initialState: createInitialState(dependencies.memorySaveService.savedVariants()),
    selectors,
    uiEvents,
    stateUpdaters,
    eventForwarders,
    config: {
        effects: effects(dependencies),
        childrenDefs: {
            game: gameDef(dependencies),
            setup: setupDef(gameDefinition("memory"), dependencies),
        },
    },
});
export const Memory = View;
export type MemoryContract = Contract;
