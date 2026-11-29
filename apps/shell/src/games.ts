import type {GameDefinition, GameId} from "@cardgames/game-api/games.model.ts";
import {battleGame} from "@cardgames/battle";
import {memoryGame} from "@cardgames/memory";
import {eightsGame} from "@cardgames/eights";
import {spiderGame} from "@cardgames/spider";
import {pouilleuxGame} from "@cardgames/pouilleux";
// new-game:imports (pnpm new-game adds the new games above this line)

// The games of the home page, in their order; each playable game gives its own definition.
// The player ranges of the games that are not playable yet are only indicative
export const GAMES: readonly GameDefinition[] = [
    battleGame,
    memoryGame,
    eightsGame,
    {id: "batailleCorse", minPlayers: 2, maxPlayers: 6, computerOpponents: true, available: false, cardCountOptions: [], suitCountOptions: []},
    spiderGame,
    {id: "crapette", minPlayers: 2, maxPlayers: 2, computerOpponents: true, available: false, cardCountOptions: [], suitCountOptions: []},
    pouilleuxGame,
    // new-game:games (pnpm new-game adds the new games above this line)
];

export const gameDefinition = (id: GameId): GameDefinition => {
    const game = GAMES.find(g => g.id === id);
    if (game === undefined) throw new Error(`Unknown game: ${id}`);
    return game;
};
