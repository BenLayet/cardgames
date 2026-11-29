// What the application uses of Memory: its definition, its screen (store and view) and its saves in the browser.
// Everything else is internal to the game.
export {memoryGame} from "./definition.ts";
export {MemoryStore, type MemoryDependencies} from "./ui/memory.component.store.ts";
export {Memory} from "./ui/memory.component.view.tsx";
export {LocalStorageMemorySaveAdapter} from "./save/memory-save.adapter.ts";
