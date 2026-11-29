import type {Effects} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import type {AudioService} from "../../../../services/audio.service.ts";
import type {SchedulerService} from "../../../../services/scheduler.service.ts";
import {type MemorySaveService, memoryVariant} from "../../../../services/memory-save.service.ts";

export type Dependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    memorySaveService: MemorySaveService,
};

// how long two cards that do not match stay face up, to be remembered, before they are turned back on their own
export const HIDE_DELAY_MS = 2000;

export const effects = ({audioService, schedulerService, memorySaveService}: Dependencies): Effects<Contract> => ({
    dealRequested: ({dealCompleted}, {payload: {cardCount, playerNames, seed}}) => {
        schedulerService.cancelAll();
        // a new game replaces the one of the same kind that could be resumed, once it is played
        memorySaveService.clear(memoryVariant(playerNames.length, cardCount));
        dealCompleted(seed ?? Math.floor(Math.random() * 2 ** 31));
    },
    // the game of the kind chosen on the menu goes on, with the names typed on the menu, which may have changed since
    restoreRequested: ({gameRestored}, {payload: {cardCount, playerNames}}) => {
        schedulerService.cancelAll();
        const saved = memorySaveService.load(memoryVariant(playerNames.length, cardCount));
        // a game of another number of players is not this one
        if (saved?.game.pairs.length === playerNames.length) gameRestored({...saved, playerNames});
    },
    // two cards that do not match left face up are turned back later
    gameRestored: ({hideTimedOut}, {values}) => {
        if (values.isWaitingToHide()) {
            const step = values.moveCount();
            schedulerService.schedule(() => hideTimedOut(step), HIDE_DELAY_MS);
        }
    },
    // the game is saved after each move: a game where nobody has played yet is not kept
    movePlayed: ({hideTimedOut, gameSaved}, {payload: move, values}) => {
        if (move.type === "flip") {
            if (values.lastMoveFoundPair()) audioService.playCheer();
            else audioService.playCardSlide();
        }
        if (values.isWaitingToHide()) {
            const step = values.moveCount();
            schedulerService.schedule(() => hideTimedOut(step), HIDE_DELAY_MS);
        }
        if (values.hasGameEnded()) return;
        const variant = values.variant();
        const saved = values.savedGame();
        if (variant !== null && saved !== null) {
            memorySaveService.save(variant, saved);
            gameSaved();
        }
    },
    // an ended game is not kept
    gameEnded: (_, {values}) => {
        const variant = values.variant();
        if (variant !== null) memorySaveService.clear(variant);
        audioService.playApplause();
    },
    menuRequested: () => {
        schedulerService.cancelAll();
        audioService.stopAll();
    },
    playAgainRequested: () => audioService.stopAll(),
    replayRequested: () => audioService.stopAll(),
});
