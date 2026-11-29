import type {Effects} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import {COMPUTER_SEAT} from "./game.component.state.ts";
import {computerMove, viewOf} from "../../../../model/eights.model.ts";
import type {AudioService} from "../../../../services/audio.service.ts";
import type {SchedulerService} from "../../../../services/scheduler.service.ts";
import {eightsVariant, type EightsSaveService} from "../../../../services/eights-save.service.ts";

export type Dependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    eightsSaveService: EightsSaveService,
};

// how long the computer thinks before each move, so that the player can follow it
export const COMPUTER_DELAY_MS = 900;

export const effects = ({audioService, schedulerService, eightsSaveService}: Dependencies): Effects<Contract> => {
    // the computer plays after a while, unless something else was played meanwhile
    const computerLater = (computerTurnStarted: (step: number) => void, values: { isComputerTurn: () => boolean, moveCount: () => number }) => {
        if (!values.isComputerTurn()) return;
        const step = values.moveCount();
        schedulerService.schedule(() => computerTurnStarted(step), COMPUTER_DELAY_MS);
    };
    return {
        dealRequested: ({dealCompleted}, {payload: {isSolo, playerNames}}) => {
            schedulerService.cancelAll();
            // a new game replaces the one of the same kind that could be resumed, once it is played
            eightsSaveService.clear(eightsVariant(isSolo, playerNames.length));
            dealCompleted(Math.floor(Math.random() * 2 ** 31));
        },
        // the game of the kind chosen on the menu goes on, with the names typed on the menu, which may have changed since
        restoreRequested: ({gameRestored}, {payload: {isSolo, playerNames}}) => {
            schedulerService.cancelAll();
            const saved = eightsSaveService.load(eightsVariant(isSolo, playerNames.length));
            // a game of another number of players is not this one
            if (saved?.game.hands.length === playerNames.length) gameRestored({...saved, isSolo, playerNames});
        },
        gameRestored: ({computerTurnStarted}, {values}) => computerLater(computerTurnStarted, values),
        // the computer chooses its move from what it may see of the game, as a player on a server would
        computerTurnStarted: ({movePlayed}, {payload: step, values}) => {
            const game = values.game();
            if (game === null || step !== values.moveCount() || !values.isComputerTurn()) return;
            movePlayed(computerMove(viewOf(game, COMPUTER_SEAT)));
        },
        // the game is saved after each move: a game where nobody has played yet is not kept
        movePlayed: ({computerTurnStarted, gameSaved}, {values}) => {
            audioService.playCardSlide();
            if (values.hasGameEnded()) return;
            const variant = values.variant();
            const saved = values.savedGame();
            if (variant !== null && saved !== null) {
                eightsSaveService.save(variant, saved);
                gameSaved();
            }
            computerLater(computerTurnStarted, values);
        },
        // an ended game is not kept; the crowd is disappointed when the computer wins
        gameEnded: (_, {values}) => {
            const variant = values.variant();
            if (variant !== null) eightsSaveService.clear(variant);
            if (values.isSolo() && values.winner() === COMPUTER_SEAT) audioService.playCrowdDisappointment();
            else audioService.playApplause();
        },
        menuRequested: () => {
            schedulerService.cancelAll();
            audioService.stopAll();
        },
        playAgainRequested: () => audioService.stopAll(),
    };
};
