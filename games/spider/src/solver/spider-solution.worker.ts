// Runs the solver apart from the screen: it gets a deal (its numbers of cards and suits and its seed),
// deals it, and answers its solution, or null
import {dealSeededTable, type SpiderVariant} from "../domain/spider.model.ts";
import {findSolution} from "../domain/spider-solver.ts";

export type SolutionRequest = { variant: SpiderVariant, seed: number };

self.onmessage = ({data: {variant, seed}}: MessageEvent<SolutionRequest>) => {
    self.postMessage(findSolution(dealSeededTable(variant, seed)));
};
