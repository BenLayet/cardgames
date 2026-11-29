import type {GameDefinition} from "@cardgames/game-api/games.model.ts";
import {CARD_COUNT_OPTIONS, SUIT_COUNT_OPTIONS, unavailableSuitCounts} from "./domain/spider.model.ts";

// What the home page and the setup screen need to know about this game
export const spiderGame: GameDefinition = {id: "spider", minPlayers: 1, maxPlayers: 1, computerOpponents: false, available: true,
    // the options of the Spider are those of its rules
    cardCountOptions: [...CARD_COUNT_OPTIONS], suitCountOptions: [...SUIT_COUNT_OPTIONS], unavailableSuitCounts: unavailableSuitCounts(),
    cardCountHints: {26: "short", 52: "medium", 104: "long"}, suitCountHints: {1: "easy", 2: "normal", 4: "hard"},
    // clock: 1 when the time played shows during the game, 0 when it is hidden (it keeps counting for the records)
    choices: [{id: "clock", options: [1, 0]}]};
