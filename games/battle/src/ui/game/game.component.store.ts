import {type Card, createDeck, JOKERS, shuffleDeck} from "@cardgames/game-api/deck.model.ts";
import type {AudioService} from "@cardgames/game-api/services/audio.service.ts";
import type {SchedulerService} from "@cardgames/game-api/services/scheduler.service.ts";
import {battleVariant, type BattleSaveService, type SavedBattleGame} from "../../domain/battle-save.service.ts";
import {Store, valuesOf} from "@cardgames/table-kit/state/store.ts";
import {DELAYS_MS} from "./game.component.timings.ts";
import {COMPUTER_SEAT, createInitialState, initialSeatState, type State} from "../../domain/game.component.state.ts";
import {simulateGame} from "../../domain/game.component.simulation.ts";
import {gameWinner, haveAllContendersPlayed, isBattleLostByAll, isBattleWonByDefault, isGameOver, roundLeader} from "../../domain/game.component.rules.ts";
import {selectors} from "./game.component.selectors.ts";

const {canCollectCards, canRevealHiddenCards, collectionStep, savedGame, seats: seatViews, winningCard} = selectors;
import * as steps from "../../domain/game.component.steps.ts";
import type {GameListener} from "@cardgames/table-kit/game-screen.store.ts";

export type GameDependencies = {
    audioService: AudioService,
    schedulerService: SchedulerService,
    battleSaveService: BattleSaveService,
};
// the players: one human against the computer, or 2 to 6 humans, with the names typed on the setup screen;
// the rounds after which the game stops (0: played to the end) and the jokers added to the deck
export type BattlePlayers = { isSolo: boolean, playerNames: (string | null)[], rounds?: number, jokers?: number };
export type Deal = { piles: Card[][], dealSeed: number };

// every player gets the same number of cards: the cards left over are not dealt
export const dealPiles = <T>(deck: T[], playerCount: number): T[][] => {
    const perPlayer = Math.floor(deck.length / playerCount);
    return Array.from({length: playerCount}, (_, seat) => deck.slice(seat * perPlayer, (seat + 1) * perPlayer));
};

// a deal is played in memory first: one whose game would never end is dealt again, however long the game
const MAX_DEALS = 100;
// the deck, with the jokers added to it
export const battleDeck = (cardCount: number, jokers = 0): Card[] => [...createDeck(cardCount), ...JOKERS.slice(0, jokers)];
const newDeal = (deck: Card[], playerCount: number, random: () => number): Deal => ({
    piles: dealPiles(shuffleDeck(deck, random), playerCount),
    dealSeed: Math.floor(random() * 2 ** 31),
});
// a quick game always ends with its last round: any deal will do
export const dealPlayableGame = (cardCount: number, playerCount: number, random: () => number = Math.random,
                                 {jokers = 0, rounds = 0}: { jokers?: number, rounds?: number } = {}): Deal => {
    const deck = battleDeck(cardCount, jokers);
    let deal = newDeal(deck, playerCount, random);
    if (rounds > 0) return deal;
    for (let attempt = 1; attempt < MAX_DEALS && simulateGame(deal.piles, deal.dealSeed).outcome !== "ends"; attempt++) {
        deal = newDeal(deck, playerCount, random);
    }
    return deal;
};

// A game of Bataille on its table. Each step changes the table, leads to the next steps when they follow at once,
// then does what it has to outside the table: a sound, a save, a step that comes later.
export class BattleGameStore extends Store<State> {
    private readonly deps: GameDependencies;
    private readonly listener: GameListener;

    constructor(deps: GameDependencies, listener: GameListener) {
        super(createInitialState());
        this.deps = deps;
        this.listener = listener;
    }

    values = () => valuesOf(selectors, this.getState());

    // the step changes a draft of the table, so that the table drawn before stays as it was
    private change(step: (state: State) => void): State {
        return this.update(draft => step(draft as State));
    }

    private after(delayMs: number, callback: () => void) {
        this.deps.schedulerService.schedule(callback, delayMs);
    }

    deal({cardCount, playerCount, isSolo, playerNames, rounds = 0, jokers = 0}: BattlePlayers & { cardCount: number, playerCount: number }) {
        const variant = battleVariant(isSolo, playerCount, cardCount, {rounds, jokers});
        this.setState({...createInitialState(), isSolo, playerNames, variant});
        // forget whatever was still pending from a previous game
        this.deps.schedulerService.cancelAll();
        // a new game replaces the one of the same kind that could be resumed
        this.deps.battleSaveService.clear(variant);
        const {piles, dealSeed} = dealPlayableGame(cardCount, playerCount, Math.random, {rounds, jokers});
        this.after(DELAYS_MS.deal, () => this.cardsDealt({piles, setAsideCount: (cardCount + jokers) % playerCount, dealSeed, roundLimit: rounds}));
    }

    // the cards are on the table
    cardsDealt(deal: steps.CardsDealt) {
        this.change(state => steps.cardsDealt(state, deal));
        this.nextCardsAwaited();
    }

    // the game of the kind chosen on the menu goes on, with the names typed on the menu,
    // which may have changed since the game was left
    restore({isSolo, playerNames, cardCount, rounds, jokers}: BattlePlayers & { cardCount: number }) {
        const variant = battleVariant(isSolo, isSolo ? 2 : playerNames.length, cardCount, {rounds, jokers});
        this.setState(state => ({...state, variant}));
        this.deps.schedulerService.cancelAll();
        const saved = this.deps.battleSaveService.load(variant);
        if (saved !== null) this.restored({...saved, isSolo, playerNames});
    }

    restored(saved: SavedBattleGame) {
        const state = this.setState(state => ({
            ...createInitialState(),
            ...structuredClone(saved),
            variant: state.variant,
            seats: structuredClone(saved.seats).map(seat => ({...initialSeatState, ...seat, canPlay: false})),
            // a resumed game shows its cards where they are, without dealing them
            isRestored: true,
        }));
        this.nextCardsAwaited();
        // a game resumed while the cards of a round are being collected goes on collecting them
        this.collectLater(state);
    }

    // a tap or a key on the pile of a seat: it lays a card, or, once a round is won,
    // turns over the hidden cards or sends the top layer of the cards played to the winner
    playerClicked(seat: number) {
        const state = this.getState();
        if (state.seats[seat]?.canPlay) this.cardPlayed(seat);
        else if (canRevealHiddenCards(state)) this.hiddenCardsRevealed();
        else if (canCollectCards(state)) this.layerCollected();
        this.deps.audioService.stopAll();
    }

    private cardPlayed(seat: number) {
        const state = this.change(state => steps.cardPlayed(state, seat));
        if (haveAllContendersPlayed(state)) this.allPlayed();
        // the computer answers only when the player's click played a card,
        // otherwise an ignored click would make the computer play alone once the next cards can be played
        if (state.isSolo && seat !== COMPUTER_SEAT && state.seats[COMPUTER_SEAT].canPlay) {
            this.after(DELAYS_MS.computerAnswer, () => this.playerClicked(COMPUTER_SEAT));
        }
    }

    // between two rounds or two steps of a battle
    private nextCardsAwaited() {
        const state = this.change(steps.nextCardsAwaited);
        if (gameWinner(state) !== null) this.gameWon();
        else if (isGameOver(state)) this.gameTied();
        else if (isBattleWonByDefault(state)) this.roundWon();
        else if (isBattleLostByAll(state)) this.cardsSetAside();
        // every contender of a battle has a single card left: no face down card is laid
        else if (haveAllContendersPlayed(state)) this.allPlayed();
        if (isGameOver(state) || state.gameEnded) return;
        // the game is saved between two rounds and two steps of a battle,
        // so that it can be resumed after going back or closing the application;
        // a game where nobody has played yet is not kept: the first save comes after the first card played
        if (state.variant !== null && state.hasPlayed) {
            this.deps.battleSaveService.save(state.variant, savedGame(state));
            this.listener.gameSaved();
        }
        // the computer may have to lay a card that the player does not: a battle when the player has a single card left
        if (state.isSolo && state.seats[COMPUTER_SEAT].canPlay && !state.seats[0].canPlay) {
            this.after(DELAYS_MS.computerAnswer, () => this.playerClicked(COMPUTER_SEAT));
        }
    }

    // every contender has laid a card: face up, the cards are shown and compared; face down, the face up ones come next
    private allPlayed() {
        if (this.getState().step === "up") {
            this.after(DELAYS_MS.suspense, () => this.cardsShown());
        } else {
            this.change(steps.faceDownStepCompleted);
            this.nextCardsAwaited();
        }
    }

    // a short look at all the cards before the winner, or the battle, is shown
    private cardsShown() {
        this.change(steps.cardsShown);
        this.after(DELAYS_MS.reviewWinner, () => {
            if (roundLeader(this.getState()) !== null) this.roundWon();
            else this.tieOccurred();
        });
    }

    private tieOccurred() {
        this.change(steps.tieOccurred);
        this.nextCardsAwaited();
    }

    // a cheer with the sparks of the winning card, for a human winner: the computer's wins stay silent
    private roundWon() {
        const state = this.change(steps.roundWon);
        const winner = seatViews(state).find(seat => seat.isRoundWinner);
        if (winningCard(state) !== null && winner && !winner.isComputer) this.deps.audioService.playCheer();
        this.collectLater(state);
    }

    private hiddenCardsRevealed() {
        const state = this.change(steps.hiddenCardsRevealed);
        this.deps.audioService.playCardSlide();
        this.collectLater(state);
    }

    // the round is over once its last layer is collected
    private layerCollected() {
        const state = this.change(steps.layerCollected);
        this.deps.audioService.playCardSlide();
        if (!state.seats.some(seat => seat.played.length > 0)) this.after(DELAYS_MS.collected, () => this.roundCompleted());
        else this.collectLater(state);
    }

    // once a round is won, the next step of the collection is done on its own if nobody taps before
    private collectLater(state: State) {
        if (!canRevealHiddenCards(state) && !canCollectCards(state)) return;
        const step = collectionStep(state);
        this.after(DELAYS_MS.autoCollect, () => {
            const now = this.getState();
            if (collectionStep(now) !== step) return;
            if (canRevealHiddenCards(now)) this.hiddenCardsRevealed();
            else if (canCollectCards(now)) this.layerCollected();
        });
    }

    private cardsSetAside() {
        this.change(steps.cardsSetAside);
        this.roundCompleted();
    }

    private roundCompleted() {
        this.change(steps.roundCompleted);
        this.nextCardsAwaited();
    }

    // against the computer, the crowd is disappointed when the computer wins; any human deserves applause
    private gameWon() {
        const state = this.change(steps.gameWon);
        this.gameEnded();
        if (state.isSolo && state.seats[COMPUTER_SEAT].rank === 1) this.deps.audioService.playCrowdDisappointment();
        else this.deps.audioService.playApplause();
    }

    private gameTied() {
        this.change(steps.gameTied);
        this.gameEnded();
    }

    // an ended game is not kept
    private gameEnded() {
        const {variant} = this.change(steps.gameEnded);
        this.listener.gameEnded();
        if (variant !== null) this.deps.battleSaveService.clear(variant);
    }
}
