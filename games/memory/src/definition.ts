import type {GameDefinition} from "@cardgames/game-api/games.model.ts";
import {MEMORY_CARD_COUNTS} from "./domain/memory.model.ts";

// What the home page and the setup screen need to know about this game
export const memoryGame: GameDefinition = {id: "memory", minPlayers: 1, maxPlayers: 6, computerOpponents: false, soloOrHumans: true, cardsShared: true, available: true,
    cardCountOptions: [...MEMORY_CARD_COUNTS], suitCountOptions: [], cardCountHints: {16: "short", 52: "long"}};
