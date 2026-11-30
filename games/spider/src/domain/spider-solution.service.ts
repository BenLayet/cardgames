import type {SolutionStep} from "./spider-solver.ts";
import type {SpiderVariant} from "./spider.model.ts";

// Finds the solution of a deal, from its start: the deal is given by its numbers of cards and suits and its seed.
// The search can take seconds with four suits, so it runs apart from the screen.
// null when no solution was found; a new search makes the one before it answer null.
export interface SpiderSolutionService {
    solve(variant: SpiderVariant, seed: number): Promise<SolutionStep[] | null>;
}
