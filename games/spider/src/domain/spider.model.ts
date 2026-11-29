import {type Card, type Rank, seededRandom, shuffleDeck, type Suit, SUITS} from "@cardgames/game-api/deck.model.ts";
import {SOLVABLE_DEAL_SEEDS} from "./spider-deals.ts";

// Spider solitaire: two decks dealt into ten columns, one deck into eight columns, or half a deck into six columns.
// Half a deck (26 cards) is played with one or two suits only: twice the spades, or the spades and the hearts.
// A completed sequence is a run from the king down to the ace of the same suit; the game is won when every card is in one.
// The functions below never change the given table, they return a new one.

// from the easiest to the hardest, as on the setup screen
export const SUIT_COUNT_OPTIONS = [1, 2, 4];
// from the shortest game to the longest, as on the setup screen
export const CARD_COUNT_OPTIONS = [26, 52, 104];
// in Spider the ace is the lowest card
const SPIDER_RANKS: readonly Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K"];
const SEQUENCE_LENGTH = SPIDER_RANKS.length;

export type SpiderLayout = {
    columnCount: number;
    // cards dealt into the columns at the start, the others stay in the stock and are dealt one per column
    initialTableauSize: number;
};
const LAYOUTS: Readonly<Record<number, SpiderLayout>> = {
    104: {columnCount: 10, initialTableauSize: 54},
    52: {columnCount: 8, initialTableauSize: 28},
    26: {columnCount: 6, initialTableauSize: 14},
};
// the numbers of suits that each number of cards can be played with
const SUIT_COUNTS_BY_CARD_COUNT: Readonly<Record<number, readonly number[]>> = {
    104: SUIT_COUNT_OPTIONS,
    52: SUIT_COUNT_OPTIONS,
    26: [1, 2],
};
export const suitCountOptionsFor = (cardCount: number): readonly number[] => SUIT_COUNTS_BY_CARD_COUNT[cardCount] ?? [];
// for each number of cards, the numbers of suits it cannot be played with
export const unavailableSuitCounts = (): Partial<Record<number, readonly number[]>> => {
    const unavailable: Partial<Record<number, readonly number[]>> = {};
    CARD_COUNT_OPTIONS.forEach(cardCount => {
        const suitCounts = SUIT_COUNT_OPTIONS.filter(suitCount => !suitCountOptionsFor(cardCount).includes(suitCount));
        if (suitCounts.length > 0) unavailable[cardCount] = suitCounts;
    });
    return unavailable;
};
// every number of cards with every number of suits it can be played with
export const SPIDER_VARIANTS: readonly SpiderVariant[] = CARD_COUNT_OPTIONS.flatMap(cardCount =>
    suitCountOptionsFor(cardCount).map(suitCount => ({cardCount, suitCount})));
export const spiderLayout = (cardCount: number): SpiderLayout => {
    if (!CARD_COUNT_OPTIONS.includes(cardCount)) throw new Error(`Spider is played with ${CARD_COUNT_OPTIONS.join(" or ")} cards, not ${cardCount}`);
    return LAYOUTS[cardCount];
};

export type SpiderCard = {
    // two decks hold the same cards twice, the id tells them apart
    id: number;
    card: Card;
    faceUp: boolean;
};
export type Table = {
    // the last card of a column is the one on top
    columns: SpiderCard[][];
    // the last card of the stock is dealt first
    stock: SpiderCard[];
    // the suit of each completed sequence
    completed: Suit[];
};
// The choices made on the setup screen; each combination has its own saved game,
// and the daily challenge of each day (its day, as "2026-11-29") another one
export type SpiderVariant = { suitCount: number; cardCount: number; daily?: string };
export const sameVariant = (a: SpiderVariant, b: SpiderVariant) =>
    a.suitCount === b.suitCount && a.cardCount === b.cardCount && a.daily === b.daily;
// a deal: its variant, and the seed of its shuffle when it is to be dealt again
export type SpiderDeal = SpiderVariant & { seed?: number };
// the number of suits and of cards of a game
export const variantOf = (table: Table): SpiderVariant => ({
    suitCount: new Set([...table.columns.flat(), ...table.stock].map(c => suitOf(c.card)).concat(table.completed)).size,
    cardCount: cardCountOf(table),
});
export type CardPosition = { column: number; index: number };

export const EMPTY_TABLE: Table = {columns: [], stock: [], completed: []};

// every card is in a column, in the stock or in a completed sequence
export const cardCountOf = (table: Table): number =>
    table.columns.reduce((count, column) => count + column.length, 0) + table.stock.length + table.completed.length * SEQUENCE_LENGTH;
export const sequenceCountOf = (table: Table): number => cardCountOf(table) / SEQUENCE_LENGTH;

export const spiderRank = (card: Card) => SPIDER_RANKS.indexOf(card.charAt(0) as Rank);
export const suitOf = (card: Card) => card.charAt(1) as Suit;

// The cards with fewer suits repeated more often: with 104 cards, 8 times spades, 4 times spades and hearts, or twice each suit
export const createSpiderDeck = (suitCount: number, cardCount: number): Card[] => {
    if (!SUIT_COUNT_OPTIONS.includes(suitCount)) throw new Error(`Spider is played with 1, 2 or 4 suits, not ${suitCount}`);
    spiderLayout(cardCount);
    if (!suitCountOptionsFor(cardCount).includes(suitCount)) throw new Error(`Spider with ${cardCount} cards is not played with ${suitCount} suits`);
    const suits = SUITS.slice(0, suitCount);
    const copies = cardCount / (suits.length * SPIDER_RANKS.length);
    return Array.from({length: copies}).flatMap(() =>
        suits.flatMap(suit => SPIDER_RANKS.map((rank): Card => `${rank}${suit}`)));
};

const revealTop = (column: SpiderCard[]): SpiderCard[] => {
    const top = column[column.length - 1] as SpiderCard | undefined;
    return top === undefined || top.faceUp ? column : [...column.slice(0, -1), {...top, faceUp: true}];
};

// Deals the cards one by one around the columns: with 104 cards, the first four columns get six cards, the others five
export const dealTable = (deck: Card[]): Table => {
    const {columnCount, initialTableauSize} = spiderLayout(deck.length);
    const cards = deck.map((card, id): SpiderCard => ({id, card, faceUp: false}));
    const columns = Array.from({length: columnCount}, (_, column) =>
        revealTop(cards.slice(0, initialTableauSize).filter((_, i) => i % columnCount === column)));
    return {columns, stock: cards.slice(initialTableauSize), completed: []};
};

// The deal of the deck shuffled from this seed: the same seed always gives the same deal
export const dealSeededTable = ({suitCount, cardCount}: SpiderVariant, seed: number): Table =>
    dealTable(shuffleDeck(createSpiderDeck(suitCount, cardCount), seededRandom(seed)));

// A seed among the deals that the solver won, so that every game can be won
export const pickSolvableSeed = ({suitCount, cardCount}: SpiderVariant, random: () => number = Math.random): number => {
    const seeds = SOLVABLE_DEAL_SEEDS[cardCount]?.[suitCount] ?? [];
    if (seeds.length === 0) throw new Error(`No solvable deal is known with ${cardCount} cards and ${suitCount} suits`);
    return seeds[Math.floor(random() * seeds.length)];
};

export const followsInSequence = (upper: SpiderCard, lower: SpiderCard) =>
    upper.faceUp && lower.faceUp
    && suitOf(upper.card) === suitOf(lower.card)
    && spiderRank(upper.card) === spiderRank(lower.card) + 1;

// Index of the first card of the run that can be moved from the bottom of a column:
// face up cards of the same suit in descending order. The length of the column when it is empty.
export const movableRunStart = (column: SpiderCard[]): number => {
    if (column.length === 0) return 0;
    let start = column.length - 1;
    while (start > 0 && followsInSequence(column[start - 1], column[start])) start--;
    return start;
};

export const canPickCards = (table: Table, {column, index}: CardPosition): boolean => {
    const cards = table.columns[column] as SpiderCard[] | undefined;
    return cards !== undefined && index < cards.length && index >= movableRunStart(cards);
};

// A run goes on an empty column, or on a card one rank higher whatever its suit
export const canMoveCards = (table: Table, from: CardPosition, to: number): boolean => {
    const target = table.columns[to] as SpiderCard[] | undefined;
    if (target === undefined || from.column === to || !canPickCards(table, from)) return false;
    const targetTop = target[target.length - 1] as SpiderCard | undefined;
    if (targetTop === undefined) return true;
    return spiderRank(targetTop.card) === spiderRank(table.columns[from.column][from.index].card) + 1;
};

// The card left on top of the source column is turned face up
export const moveCards = (table: Table, from: CardPosition, to: number): Table => {
    if (!canMoveCards(table, from, to)) throw new Error("These cards cannot be moved there");
    const moved = table.columns[from.column].slice(from.index);
    return {
        ...table,
        columns: table.columns.map((column, i) => {
            if (i === from.column) return revealTop(column.slice(0, from.index));
            if (i === to) return [...column, ...moved];
            return column;
        }),
    };
};

// A row can only be dealt when no column is empty
export const canDealRow = (table: Table): boolean =>
    table.stock.length > 0 && table.columns.every(column => column.length > 0);

export const stockRowCount = (table: Table): number => Math.ceil(table.stock.length / table.columns.length);

// One face up card on each column
export const dealRow = (table: Table): Table => {
    if (!canDealRow(table)) throw new Error("A row cannot be dealt now");
    const row = table.stock.slice(-table.columns.length).reverse();
    return {
        ...table,
        stock: table.stock.slice(0, -row.length),
        columns: table.columns.map((column, i) => i < row.length ? [...column, {...row[i], faceUp: true}] : column),
    };
};

const endsWithCompletedSequence = (column: SpiderCard[]) =>
    column.length >= SEQUENCE_LENGTH && movableRunStart(column) <= column.length - SEQUENCE_LENGTH;

export const hasCompletedSequence = (table: Table): boolean => table.columns.some(endsWithCompletedSequence);

// Removes every completed sequence from the bottom of the columns and turns the card left on top face up
export const collectCompletedSequences = (table: Table): Table => {
    const completed = [...table.completed];
    const columns = table.columns.map(column => {
        if (!endsWithCompletedSequence(column)) return column;
        completed.push(suitOf(column[column.length - 1].card));
        return revealTop(column.slice(0, -SEQUENCE_LENGTH));
    });
    return {...table, columns, completed};
};

export const isWon = (table: Table): boolean =>
    table.completed.length > 0 && table.stock.length === 0 && table.columns.every(column => column.length === 0);

// The columns where the cards from this position can go
export const destinationsOf = (table: Table, from: CardPosition): number[] =>
    table.columns.flatMap((_, to) => canMoveCards(table, from, to) ? [to] : []);

// The columns offered when the cards are clicked: the only card of their suit that can take them,
// else the cards that can take them, else the leftmost empty column.
// Dropping the cards on any empty column remains possible.
export const clickDestinationsOf = (table: Table, from: CardPosition): number[] => {
    const destinations = destinationsOf(table, from);
    const onCards = destinations.filter(to => table.columns[to].length > 0);
    const suit = suitOf(table.columns[from.column][from.index].card);
    const onSuit = onCards.filter(to => suitOf(table.columns[to][table.columns[to].length - 1].card) === suit);
    if (onSuit.length === 1) return onSuit;
    return onCards.length > 0 ? onCards : destinations.slice(0, 1);
};

export type Move = { from: CardPosition, to: number };
export type Hint = { kind: "move", from: CardPosition } | { kind: "emptyColumn" } | { kind: "deal" } | { kind: "none" };

// How useful a move is, or null when it changes nothing worth doing
const moveScore = (table: Table, {from, to}: Move): number | null => {
    const column = table.columns[from.column];
    const moved = column[from.index];
    const below = from.index > 0 ? column[from.index - 1] : undefined;
    const target = table.columns[to] as SpiderCard[] | undefined;
    const targetTop = target?.[target.length - 1];
    // a whole column moved to an empty one stays the same
    if (below === undefined && targetTop === undefined) return null;
    const buildsSuit = targetTop !== undefined && suitOf(targetTop.card) === suitOf(moved.card);
    // the cards already lie on a card one rank higher: moving them only helps to join their own suit
    if (below?.faceUp === true && spiderRank(below.card) === spiderRank(moved.card) + 1) {
        return buildsSuit && suitOf(below.card) !== suitOf(moved.card) ? 1 : null;
    }
    let score = 0;
    if (buildsSuit) score += 2;
    if (below !== undefined && !below.faceUp) score += 3;
    if (below === undefined) score += 1;
    // an empty column is precious: better use a card when there is one
    if (targetTop === undefined) score -= 2;
    return score;
};

// The useful moves, the most useful first: building a suit, turning a card over, emptying a column
export const findMoves = (table: Table): Move[] =>
    table.columns
        .flatMap((column, columnIndex) => {
            if (column.length === 0) return [];
            const from = {column: columnIndex, index: movableRunStart(column)};
            return destinationsOf(table, from).map(to => ({from, to}));
        })
        .map(move => ({move, score: moveScore(table, move)}))
        .filter((scored): scored is { move: Move, score: number } => scored.score !== null)
        .sort((a, b) => b.score - a.score)
        .map(scored => scored.move);

// The hints shown one after the other: the cards that can usefully move onto a card, once each,
// then, said in words only, that an empty column can be used,
// else dealing a row, else nothing left to do
export const findHints = (table: Table): Hint[] => {
    const moves = findMoves(table);
    const ontoCards = moves
        .filter(move => table.columns[move.to].length > 0)
        .filter((move, i, all) => all.findIndex(other => other.from.column === move.from.column) === i)
        .map((move): Hint => ({kind: "move", from: move.from}));
    // moving a run to an empty column is worth it whenever it uncovers a card, even one that seemed in place
    const canUseEmptyColumn = table.columns.some(column => column.length === 0)
        && table.columns.some(column => movableRunStart(column) > 0);
    const emptyColumn: Hint[] = canUseEmptyColumn ? [{kind: "emptyColumn"}] : [];
    const hints = [...ontoCards, ...emptyColumn];
    if (hints.length > 0) return hints;
    return [canDealRow(table) ? {kind: "deal"} : {kind: "none"}];
};

// A position the player saved to go back to it later, with what the undo needs from there
export type SavedPosition = {
    table: Table;
    // the tables before the moves that led to this position, for the undo after going back to it
    history: Table[];
    moveCount: number;
    // when it was saved, in milliseconds since 1970
    savedAt: number;
};

// A game in progress, as it is saved to be resumed later
export type SavedSpiderGame = {
    table: Table;
    // the tables before the last moves, for the undo
    history: Table[];
    moveCount: number;
    // the positions saved by the player, the oldest first
    positions: SavedPosition[];
    // the time played, null for a game started before the time was measured
    elapsedMs: number | null;
    // the seed of the deal, to deal it again; null for a game dealt before it was kept
    seed: number | null;
    // whether a move was undone (or a saved position taken back), and whether a hint was asked, for the achievements
    usedUndo: boolean;
    usedHint: boolean;
};

// the player keeps a few positions at most: a new one beyond that replaces the oldest
export const MAX_SAVED_POSITIONS = 3;
export const withSavedPosition = (positions: SavedPosition[], position: SavedPosition): SavedPosition[] =>
    [...positions, position].slice(-MAX_SAVED_POSITIONS);
// the position that a new one replaces, null while there is room
export const replacedPosition = (positions: SavedPosition[]): SavedPosition | null =>
    positions.length < MAX_SAVED_POSITIONS ? null : positions[0];

const isSpiderCard = (value: unknown): value is SpiderCard => {
    const card = value as Partial<SpiderCard> | null;
    return typeof card === "object" && card !== null
        && typeof card.id === "number"
        && typeof card.faceUp === "boolean"
        && typeof card.card === "string" && spiderRank(card.card) >= 0 && SUITS.includes(suitOf(card.card));
};
const isCardList = (value: unknown): value is SpiderCard[] => Array.isArray(value) && value.every(isSpiderCard);
const isTable = (value: unknown): value is Table => {
    const table = value as Partial<Table> | null;
    return typeof table === "object" && table !== null
        && Array.isArray(table.columns) && table.columns.every(isCardList)
        && isCardList(table.stock)
        && Array.isArray(table.completed) && table.completed.every(suit => SUITS.includes(suit))
        && CARD_COUNT_OPTIONS.includes(cardCountOf(table as Table))
        && table.columns.length === spiderLayout(cardCountOf(table as Table)).columnCount;
};

const isSavedPosition = (value: unknown): value is SavedPosition => {
    const position = value as Partial<SavedPosition> | null;
    return typeof position === "object" && position !== null
        && isTable(position.table)
        && Array.isArray(position.history) && position.history.every(isTable)
        && typeof position.moveCount === "number"
        && typeof position.savedAt === "number";
};

// Data read back from the storage may have been written by another version of the game, or changed by hand
export const isSavedSpiderGame = (value: unknown): value is SavedSpiderGame => {
    const game = value as Partial<SavedSpiderGame> | null;
    return typeof game === "object" && game !== null
        && isTable(game.table)
        && Array.isArray(game.history) && game.history.every(isTable)
        && typeof game.moveCount === "number"
        && Array.isArray(game.positions) && game.positions.every(isSavedPosition)
        && (game.elapsedMs === null || (typeof game.elapsedMs === "number" && Number.isFinite(game.elapsedMs) && game.elapsedMs >= 0))
        && (game.seed === null || Number.isInteger(game.seed))
        && typeof game.usedUndo === "boolean" && typeof game.usedHint === "boolean";
};
