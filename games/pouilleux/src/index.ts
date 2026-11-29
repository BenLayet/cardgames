// What the application uses of Pouilleux: its definition, its screen (store and view) and its saves in the browser.
// Everything else is internal to the game.
export {pouilleuxGame} from "./definition.ts";
export {PouilleuxStore, type PouilleuxDependencies} from "./ui/pouilleux.component.store.ts";
export {Pouilleux} from "./ui/pouilleux.component.view.tsx";
export {LocalStoragePouilleuxSaveAdapter} from "./save/pouilleux-save.adapter.ts";
