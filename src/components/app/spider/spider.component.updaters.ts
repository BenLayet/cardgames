import type {StateUpdaters} from "@softer-components/types";

import type {Contract} from "./spider.component.contract";
import type {State} from "./spider.component.state";
import {withWin} from "../../../model/spider-records.model.ts";
import {sameVariant} from "../../../model/spider.model.ts";
import {progressAfterWin} from "../../../model/spider-progress.model.ts";

export const stateUpdaters: StateUpdaters<Contract, State> = {
    // the new game replaces the saved one with the same numbers of suits and cards;
    // it is kept, to be resumed, only from its first move
    startGameRequested: ({state, values}) => {
        state.isStarted = true;
        state.unlocked = [];
        state.savedVariants = state.savedVariants.filter(saved => !sameVariant(saved, values.variant()));
    },
    // the game played may be the daily challenge, saved apart from the other games
    gameSaved: ({state, values}) => {
        if (!state.savedVariants.some(saved => sameVariant(saved, values.playedVariant()))) state.savedVariants.push(values.playedVariant());
    },
    resumeRequested: ({state}) => {
        state.isStarted = true;
        state.unlocked = [];
    },
    dailyChallengeStarted: ({state, payload: today}) => {
        state.isStarted = true;
        state.unlocked = [];
        state.today = today;
    },
    goHomeRequested: ({state}) => {
        state.isStarted = false;
    },
    // a won game is not kept
    gameFinished: ({state, values}) => {
        state.savedVariants = state.savedVariants.filter(saved => !sameVariant(saved, values.playedVariant()));
    },
    // the records keep the win, the progress what it adds: a day won, the achievements it unlocks
    winRecorded: ({state, payload: {usedUndo, usedHint, ...win}}) => {
        state.wins = withWin(state.wins, win);
        const {progress, unlocked} = progressAfterWin(state.progress, {...win, usedUndo, usedHint});
        state.progress = progress;
        state.unlocked = unlocked;
    },
    recordsCleared: ({state}) => {
        state.wins = [];
    },
};
