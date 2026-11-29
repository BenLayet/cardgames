import {defineConfig} from "vitest/config";

// The unit tests of every package of the workspace, next to their code: pnpm test
export default defineConfig({
    test: {
        // relative to where it runs: the root runs every test, a package (pnpm --filter … test) its own
        include: ["**/src/**/*.test.ts"],
        // the template of a new game is copied by pnpm new-game, its tests run in the game made
        exclude: ["**/node_modules/**", "**/dist/**", "templates/**"],
    },
});
