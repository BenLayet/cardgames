import type {GameDefinition} from "@cardgames/game-api/games.model.ts";

// What the home page and the setup screen need to know about this game
export const pouilleuxGame: GameDefinition = // more fun at 3 or 4: the player against two computers by default
{id: "pouilleux", minPlayers: 2, maxPlayers: 6, defaultPlayers: 3, computerOpponents: true, mixedSeats: true, available: true, cardCountOptions: [], suitCountOptions: []};
