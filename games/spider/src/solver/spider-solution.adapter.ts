import type {SpiderSolutionService} from "../domain/spider-solution.service.ts";
import type {SolutionStep} from "../domain/spider-solver.ts";
import type {SpiderVariant} from "../domain/spider.model.ts";
import type {SolutionRequest} from "./spider-solution.worker.ts";

// The solver in a web worker, so that the screen stays responsive during a search of several seconds.
// A new search stops the one before it, which answers null; without workers, there is no solution.
export class WorkerSpiderSolutionAdapter implements SpiderSolutionService {
    private stopCurrent: () => void = () => undefined;

    solve(variant: SpiderVariant, seed: number): Promise<SolutionStep[] | null> {
        this.stopCurrent();
        return new Promise(resolve => {
            let worker: Worker;
            try {
                worker = new Worker(new URL("./spider-solution.worker.ts", import.meta.url), {type: "module"});
            } catch {
                resolve(null);
                return;
            }
            const done = (solution: SolutionStep[] | null) => {
                worker.terminate();
                this.stopCurrent = () => undefined;
                resolve(solution);
            };
            this.stopCurrent = () => done(null);
            worker.onmessage = ({data}: MessageEvent<SolutionStep[] | null>) => done(data);
            worker.onerror = () => done(null);
            worker.postMessage({variant, seed} satisfies SolutionRequest);
        });
    }
}
