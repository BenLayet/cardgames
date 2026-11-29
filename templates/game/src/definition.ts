import type {GameDefinition} from "@cardgames/game-api/games.model.ts";

// What the home page and the setup screen need to know about this game.
// available: false keeps it off the home page; open it during development with pnpm dev and /?game=__id__.
// Set it to true once the game can be played from start to end (CLAUDE.md §1).
// The fields are explained in packages/game-api/src/games.model.ts.
export const __name__Game: GameDefinition = {
    id: "__id__", minPlayers: 2, maxPlayers: 4, available: false,
    // the setup screen offers the number of players and their names; computerOpponents: true lets a seat be the computer
    mixedSeats: true, computerOpponents: false,
    cardCountOptions: [], suitCountOptions: [],
};
