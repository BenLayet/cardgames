// What the application uses of Eights: its definition, its screen (store and view) and its saves in the browser.
// Everything else is internal to the game.
export {eightsGame} from "./definition.ts";
export {EightsStore, type EightsDependencies} from "./ui/eights.component.store.ts";
export {Eights} from "./ui/eights.component.view.tsx";
export {LocalStorageEightsSaveAdapter} from "./save/eights-save.adapter.ts";
