import {describe, expect, it} from "vitest";

import {decodeProgress, encodeProgress} from "./spider-progress.adapter.ts";
import {NO_PROGRESS} from "../domain/spider-progress.model.ts";

describe("stored Spider progress", () => {
    it("reads back what was stored", () => {
        const progress = {winCount: 3, streak: {current: 2, best: 4, lastDay: "2026-11-28"}, achievements: {firstWin: 1, noHint: 2}};
        expect(decodeProgress(encodeProgress(progress))).toEqual(progress);
    });

    it.each(["", "[]", "not json", "{\"format\":1,\"winCount\":\"x\"}", "{\"format\":9,\"winCount\":1}",
        "{\"format\":1,\"winCount\":1,\"streak\":{\"current\":1,\"best\":1,\"lastDay\":null},\"achievements\":{\"unknown\":1}}"])("ignores %j", text => {
        expect(decodeProgress(text)).toEqual(NO_PROGRESS);
    });
});
