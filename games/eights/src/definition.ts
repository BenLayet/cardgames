import type {GameDefinition} from "@cardgames/game-api/games.model.ts";

// What the home page and the setup screen need to know about this game
export const eightsGame: GameDefinition = {id: "huitAmericain", minPlayers: 2, maxPlayers: 6, computerOpponents: true, soloOrHumans: true, available: true, cardCountOptions: [], suitCountOptions: []};
