import type {GameId} from "@cardgames/game-api/games.model.ts";

// the games that have their rules written, see "rules" in the translations
const GAMES_WITH_RULES = ["bataille", "memory", "huitAmericain", "pouilleux", "spider"] as const;
export type GameWithRules = (typeof GAMES_WITH_RULES)[number];
export const hasRules = (gameId: GameId): gameId is GameWithRules => (GAMES_WITH_RULES as readonly GameId[]).includes(gameId);
