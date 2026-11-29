import {defineConfig} from "vitest/config";

// The unit tests of every package of the workspace, next to their code: pnpm test
export default defineConfig({
    test: {
        // relative to where it runs: the root runs every test, a package (pnpm --filter … test) its own
        include: ["**/src/**/*.test.ts"],
    },
});
