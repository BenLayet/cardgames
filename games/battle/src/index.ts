// What the application uses of Battle: its definition, its screen (store and view) and its saves in the browser.
// Everything else is internal to the game.
export {battleGame} from "./definition.ts";
export {BattleStore, type BattleDependencies} from "./ui/battle.component.store.ts";
export {Battle} from "./ui/battle.component.view.tsx";
export {LocalStorageBattleSaveAdapter} from "./save/battle-save.adapter.ts";
