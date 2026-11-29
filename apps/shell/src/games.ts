import type {GameDefinition, GameId} from "@cardgames/game-api/games.model.ts";
import {battleGame} from "@cardgames/battle/definition.ts";
import {memoryGame} from "@cardgames/memory/definition.ts";
import {eightsGame} from "@cardgames/eights/definition.ts";
import {spiderGame} from "@cardgames/spider/definition.ts";
import {pouilleuxGame} from "@cardgames/pouilleux/definition.ts";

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
];

export const gameDefinition = (id: GameId): GameDefinition => {
    const game = GAMES.find(g => g.id === id);
    if (game === undefined) throw new Error(`Unknown game: ${id}`);
    return game;
};
