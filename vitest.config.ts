import {defineConfig} from "vitest/config";

// The unit tests of every package of the workspace, next to their code: pnpm test
export default defineConfig({
    test: {
        include: ["{packages,games,apps}/*/src/**/*.test.ts"],
    },
});
