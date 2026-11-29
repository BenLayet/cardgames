import type {GameDefinition} from "@cardgames/game-api/games.model.ts";

// What the home page and the setup screen need to know about this game
export const battleGame: GameDefinition = {id: "bataille", minPlayers: 2, maxPlayers: 6, computerOpponents: true, soloOrHumans: true, minCardsPerPlayer: 4, available: true, cardCountOptions: [12, 16, 32, 52], suitCountOptions: [],
    // rounds: 0 for a game played to the end; jokers: how many are added to the deck
    choices: [{id: "rounds", options: [0, 20, 50]}, {id: "jokers", options: [0, 2]}]};
