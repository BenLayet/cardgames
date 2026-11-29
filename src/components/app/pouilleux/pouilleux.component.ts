import type {ComponentDef} from "@softer-components/types";

import {type Contract, uiEvents} from "./pouilleux.component.contract";
import {eventForwarders} from "./pouilleux.component.forwarders";
import {selectors} from "./pouilleux.component.selectors";
import {type State, createInitialState} from "./pouilleux.component.state";
import {stateUpdaters} from "./pouilleux.component.updaters";
import {type Dependencies, effects} from "./pouilleux.component.effects";
import {View} from "./pouilleux.component.view";
import {gameDef, type GameDependencies} from "./game";
import {setupDef, type SetupDependencies} from "../setup";
import {gameDefinition} from "../../../model/games.model.ts";

export type PouilleuxDependencies = Dependencies & GameDependencies & SetupDependencies;
export const pouilleuxDef = (dependencies: PouilleuxDependencies): ComponentDef<Contract, State> => ({
    initialState: createInitialState(dependencies.pouilleuxSaveService.savedVariants()),
    selectors,
    uiEvents,
    stateUpdaters,
    eventForwarders,
    config: {
        effects: effects(dependencies),
        childrenDefs: {
            game: gameDef(dependencies),
            setup: setupDef(gameDefinition("pouilleux"), dependencies),
        },
    },
});
export const Pouilleux = View;
export type PouilleuxContract = Contract;
