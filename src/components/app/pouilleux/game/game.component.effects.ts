import type {Effects} from "@softer-components/types";

import type {Contract} from "./game.component.contract.ts";
import {computerMove, type PouilleuxGame, type PouilleuxMove, viewOf} from "../../../../model/pouilleux.model.ts";
import type {AudioService} from "../../../../services/audio.service.ts";
import type {SchedulerService} from "../../../../services/scheduler.service.ts";
import {pouilleuxVariant, type PouilleuxSaveService} from "../../../../services/pouilleux-save.service.ts";

export type Dependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    pouilleuxSaveService: PouilleuxSaveService,
};

// how long the computer hesitates before each move, so that the players can follow it: longer before it draws
export const COMPUTER_DELAY_MS = 1100;
const COMPUTER_DELAYS_MS: Record<PouilleuxMove["type"], number> = {draw: COMPUTER_DELAY_MS, pair: 700, endTurn: 800};

export const effects = ({audioService, schedulerService, pouilleuxSaveService}: Dependencies): Effects<Contract> => {
    // the computer whose turn it is plays after a while, unless something else was played meanwhile
    const computerLater = (computerTurnStarted: (step: number) => void, values: { game: () => PouilleuxGame | null, isComputerTurn: () => boolean, moveCount: () => number }) => {
        const game = values.game();
        if (!values.isComputerTurn() || game === null) return;
        const move = computerMove(viewOf(game, game.turn), () => 0);
        if (move === null) return;
        const step = values.moveCount();
        schedulerService.schedule(() => computerTurnStarted(step), COMPUTER_DELAYS_MS[move.type]);
    };
    return {
        dealRequested: ({dealCompleted}, {payload: {seats}}) => {
            schedulerService.cancelAll();
            // a new game replaces the one of the same kind that could be resumed, once it is played
            pouilleuxSaveService.clear(pouilleuxVariant(seats));
            dealCompleted(Math.floor(Math.random() * 2 ** 31));
        },
        // a computer may be the first one to play
        dealCompleted: ({computerTurnStarted}, {values}) => computerLater(computerTurnStarted, values),
        // the game of the kind chosen on the menu goes on, with the names typed on the menu, which may have changed since
        restoreRequested: ({gameRestored}, {payload: {seats, playerNames}}) => {
            schedulerService.cancelAll();
            const saved = pouilleuxSaveService.load(pouilleuxVariant(seats));
            // a game of other players is not this one
            if (saved?.game.hands.length === seats.length) gameRestored({...saved, seats, playerNames});
        },
        gameRestored: ({computerTurnStarted}, {values}) => computerLater(computerTurnStarted, values),
        // the computer plays from what it may see of the game, as a player on a server would
        computerTurnStarted: ({movePlayed}, {payload: step, values}) => {
            const game = values.game();
            if (game === null || step !== values.moveCount() || !values.isComputerTurn()) return;
            const move = computerMove(viewOf(game, game.turn), Math.random);
            if (move !== null) movePlayed(move);
        },
        // the game is saved after each move: a game where nobody has played yet is not kept
        movePlayed: ({computerTurnStarted, gameSaved}, {payload: move, values}) => {
            if (move.type === "pair") audioService.playPop();
            else if (move.type === "draw") audioService.playCardSlide();
            if (values.hasGameEnded()) return;
            const variant = values.variant();
            const saved = values.savedGame();
            if (variant !== null && saved !== null) {
                pouilleuxSaveService.save(variant, saved);
                gameSaved();
            }
            computerLater(computerTurnStarted, values);
        },
        // an ended game is not kept; against computers, the crowd is disappointed when the single human keeps the jack
        gameEnded: (_, {values}) => {
            const variant = values.variant();
            if (variant !== null) pouilleuxSaveService.clear(variant);
            if (values.isSingleHuman() && values.loser() === values.viewer()) audioService.playCrowdDisappointment();
            else audioService.playApplause();
        },
        menuRequested: () => {
            schedulerService.cancelAll();
            audioService.stopAll();
        },
        playAgainRequested: () => audioService.stopAll(),
    };
};
