import {useTranslation} from "react-i18next";
import {type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useEffectEvent, useRef, useState} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faBackwardStep, faBookmark, faForwardStep, faLightbulb, faRoute, faRotateLeft} from "@fortawesome/free-solid-svg-icons";

import type {SpiderGameStore} from "./game.component.store.ts";
import {selectors} from "./game.component.selectors.ts";
import {useValues} from "@cardgames/table-kit/state/store.ts";
import {CardView} from "@cardgames/cards/CardView.tsx";
import {CompactCardView} from "@cardgames/cards/CompactCardView.tsx";
import {CARD_RATIO, isCompactWidth} from "@cardgames/cards/card-size.ts";
import {useMeasure} from "@cardgames/table-kit/hooks/useMeasure.ts";
import {type Celebration, type ScreenPoint, useCardFlight} from "@cardgames/cards/useCardFlight.ts";
import {Sparks, type SparksHandle} from "@cardgames/table-kit/sparks/Sparks.tsx";
import {cardOffsets} from "./game.component.layout.ts";
import {AppBar} from "@cardgames/table-kit/navigation/AppBar.tsx";
import {TableActions} from "@cardgames/table-kit/navigation/TableActions.tsx";
import {Fireworks} from "@cardgames/table-kit/fireworks/Fireworks.tsx";
import {EndMessage} from "@cardgames/table-kit/end-message/EndMessage.tsx";
import {spiderRank} from "../../domain/spider.model.ts";
import {useCardPointer} from "./useCardPointer.ts";
import {usePressRepeat} from "@cardgames/table-kit/hooks/usePressRepeat.ts";
import {SpiderPositions} from "./SpiderPositions.tsx";
import {SpiderClock} from "./SpiderClock.tsx";
import {SpiderSolutionConfirm} from "./SpiderSolutionConfirm.tsx";

// columns always have room for this many card heights, even on a short screen
const MIN_COLUMN_ROOM = 2;
// space kept free below the columns
const BOTTOM_MARGIN_PX = 8;

// the columns stop above the status line and the actions of the game, when these lie below them
const bottomLimit = (columns: DOMRect, below: (Element | null)[]) => Math.min(window.innerHeight, ...below.map(element => {
    const rect = element?.getBoundingClientRect();
    return rect && rect.height > 0 && rect.left < columns.right && rect.right > columns.left ? rect.top : window.innerHeight;
}));

// holding Undo undoes four moves a second, holding Next or Previous of the solution plays four steps a second
const UNDO_REPEAT_MS = 250;
const SOLUTION_REPEAT_MS = 250;

// the sparks of a completed sequence, as for the winner of a Bataille round: how many, and how fast in part of the card width
// per frame; from the sequence whole in its column, then from its place when it lands there
const WHOLE_SPARKS = {count: 70, speed: 0.045};
const LANDED_SPARKS = {count: 50, speed: 0.04};
// a column emptied: fewer and slower sparks, a small reward
const EMPTIED_SPARKS = {count: 18, speed: 0.025};
// gold, mixed with the colour of the suit
const suitColor = (suit: string | undefined) => suit === "H" || suit === "D" ? "--app-ruby" : "--app-ink";

// a dragged card follows the pointer, it does not fly
const isDraggedElement = (element: HTMLElement) => element.classList.contains("spider-card--dragged");

// barActions: what is added to the top bar; victory: what the victory says about the won game
export const Game = ({store, onBack, onPlayAgain, onMenu, barActions, victory, showClock = false}: {
    store: SpiderGameStore, onBack: () => void, onPlayAgain: () => void, onMenu: () => void,
    barActions?: ReactNode, victory?: ReactNode, showClock?: boolean,
}) => {
    const v = useValues(store, selectors);
    const {t} = useTranslation();
    const undoPress = usePressRepeat(() => store.undo(), v.canUndo, UNDO_REPEAT_MS);
    const [arePositionsOpen, setPositionsOpen] = useState(false);
    const [isSolutionAsked, setSolutionAsked] = useState(false);
    const nextPress = usePressRepeat(() => store.nextSolutionStep(), v.canPlayNextStep, SOLUTION_REPEAT_MS);
    const previousPress = usePressRepeat(() => store.previousSolutionStep(), v.canTakeBackStep, SOLUTION_REPEAT_MS);
    // while the solution is shown, its next step is pointed at: the cards that move and where they go, or the stock
    const nextMove = v.nextSolutionStep?.kind === "move" ? v.nextSolutionStep.move : null;
    const selected = v.isShowingSolution ? nextMove?.from ?? null : v.selected;
    const destinations = v.isShowingSolution ? (nextMove === null ? [] : [nextMove.to]) : v.destinations;
    const isStockPointed = v.isShowingSolution ? v.nextSolutionStep?.kind === "deal" : v.hint?.kind === "deal";
    const pointer = useCardPointer(v.movableRunStarts, outcome => {
        if (outcome.kind === "cardClicked") store.cardClicked(outcome.position);
        if (outcome.kind === "columnClicked") store.columnClicked(outcome.column);
        if (outcome.kind === "cardsDropped") store.cardsDropped(outcome.move);
    });
    // the size of the cards and the height left below the top of the columns decide how the columns are laid out
    const columnsRef = useRef<HTMLDivElement>(null);
    const statusRef = useRef<HTMLDivElement>(null);
    const actionsRef = useRef<HTMLDivElement>(null);
    const measured = useMeasure(() => {
        const columns = columnsRef.current?.getBoundingClientRect();
        const card = columnsRef.current?.firstElementChild?.getBoundingClientRect();
        if (!columns || !card || card.width === 0) return null;
        const cardHeight = card.width * CARD_RATIO;
        return {
            compact: isCompactWidth(card.width),
            cardHeight,
            // in card heights, below the top of the first card of a column
            room: Math.max(MIN_COLUMN_ROOM, (bottomLimit(columns, [statusRef.current, actionsRef.current]) - columns.top - BOTTOM_MARGIN_PX) / cardHeight - 1),
        };
    }, [columnsRef]);
    const compact = measured?.compact ?? false;
    // the cards fly to where they go, and the dealt cards come from the stock
    const tableRef = useRef<HTMLDivElement>(null);
    const stockRef = useRef<HTMLButtonElement>(null);
    const slotsRef = useRef<HTMLDivElement>(null);
    const sparks = useRef<SparksHandle>(null);
    const celebrate = (at: ScreenPoint, sequence: number, moment: Celebration) => {
        const cardWidth = (measured?.cardHeight ?? 0) / CARD_RATIO;
        const {count, speed} = moment === "landed" ? LANDED_SPARKS : WHOLE_SPARKS;
        sparks.current?.burst({...at, color: suitColor(v.completed[sequence]), count, speed: cardWidth * speed});
        if (moment === "whole") store.sequenceCelebrated();
    };
    // a move that empties a column (not an undo, not a completed sequence leaving) gets a few sparks, without sound
    const previous = useRef({columns: v.columns, played: v.playedCount, completed: v.completed.length});
    const onColumnsChanged = useEffectEvent(() => {
        const before = previous.current;
        previous.current = {columns: v.columns, played: v.playedCount, completed: v.completed.length};
        if (v.playedCount <= before.played || v.completed.length > before.completed || before.columns.length !== v.columns.length) return;
        const emptied = v.columns.findIndex((column, index) => column.length === 0 && before.columns[index].length > 0);
        const element = columnsRef.current?.querySelector(`[data-column="${emptied}"]`);
        if (emptied < 0 || !element) return;
        const rect = element.getBoundingClientRect();
        const cardWidth = (measured?.cardHeight ?? 0) / CARD_RATIO;
        sparks.current?.burst({x: rect.left + rect.width / 2, y: rect.top + cardWidth * CARD_RATIO / 2, color: "--app-gold",
            count: EMPTIED_SPARKS.count, speed: cardWidth * EMPTIED_SPARKS.speed});
    });
    useEffect(() => {
        onColumnsChanged();
    }, [v.columns]);
    const isCollecting = useCardFlight(tableRef, stockRef, {count: v.completed.length, slots: slotsRef, celebrate}, isDraggedElement);
    const Face = compact ? CompactCardView : CardView;
    // the victory shows once the last sequence has reached its place
    const isVictoryShown = v.hasGameEnded && !isCollecting;
    const onVictoryShown = useEffectEvent(() => store.victoryShown());
    useEffect(() => {
        if (isVictoryShown) onVictoryShown();
    }, [isVictoryShown]);
    // the game is kept with its time when the application goes to the background, it may never come back
    const onHidden = useEffectEvent(() => {
        if (document.hidden) store.hidden();
    });
    useEffect(() => {
        document.addEventListener("visibilitychange", onHidden);
        return () => document.removeEventListener("visibilitychange", onHidden);
    }, []);

    // the keyboard plays like a tap: Enter or Space on a card or an empty column, Escape puts the raised cards down
    const onPress = (action: () => void) => (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        action();
    };
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && v.selected !== null) store.columnClicked(v.selected.column);
    };
    // a card played with the keyboard keeps the focus where it goes, or the focus goes to the first card that can move
    const focusedCardId = useRef<number | null>(null);
    useEffect(() => {
        const id = focusedCardId.current;
        if (id === null || !columnsRef.current) return;
        if (columnsRef.current.contains(document.activeElement)) return;
        const card = columnsRef.current.querySelector<HTMLElement>(`[data-card-id="${id}"][tabindex]`)
            ?? columnsRef.current.querySelector<HTMLElement>("[tabindex]");
        card?.focus();
    }, [v.columns]);

    const onCardKey = (event: KeyboardEvent, cardId: number, position: { column: number, index: number }) => onPress(() => {
        focusedCardId.current = cardId;
        store.cardClicked(position);
    })(event);

    const isSelected = (column: number, index: number) =>
        selected !== null && selected.column === column && index >= selected.index;

    return <div ref={tableRef} className="spider-table vstack gap-3" style={{"--spider-columns": v.columns.length} as CSSProperties}>
        <AppBar title={t("games.spider")} level={2} onBack={onBack} rulesOf="spider" actions={barActions}/>
        <div className="spider-top-bar d-flex justify-content-between align-items-start gap-2">
            <div ref={slotsRef} className="spider-completed" role="group" aria-label={t("completedSequences", {count: v.completed.length})}>
                {Array.from({length: v.sequenceCount}, (_, i) => <div key={i} className="spider-slot">
                    {v.completed[i] && <div className="spider-card"><Face card={`K${v.completed[i]}`}/></div>}
                </div>)}
            </div>
                <button ref={stockRef} className={`spider-stock ${v.isDealBlocked ? "spider-stock--blocked" : ""} ${isStockPointed ? "spider-hint" : ""}`}
                        disabled={!v.canDealRow || v.isShowingSolution}
                        title={v.isDealBlocked ? t("dealBlocked") : t("dealRow", {count: v.stockRowCount})}
                        aria-label={v.isDealBlocked ? t("dealBlocked") : t("dealRow", {count: v.stockRowCount})}
                        onClick={() => store.stockClicked()}>
                    {Array.from({length: v.stockRowCount}, (_, i) =>
                        <div key={i} className="spider-card spider-stock-card" style={{left: `${i * 6}px`}}>
                            <Face faceUp={false}/>
                        </div>)}
                </button>
        </div>
        <div ref={columnsRef} className="spider-columns"
             {...(v.isShowingSolution ? {} : pointer.handlers)} onKeyDown={onKeyDown}>
            {v.columns.map((column, columnIndex) => {
                const offsets = cardOffsets(column, measured?.room ?? MIN_COLUMN_ROOM, compact, measured?.cardHeight);
                const columnClasses = [
                    "spider-column",
                    destinations.includes(columnIndex) ? "spider-column--destination" : "",
                ].join(" ");
                // an empty column where the raised cards can go takes the focus, a column with cards is reached by its cards
                const isFocusableColumn = !v.isShowingSolution && column.length === 0 && v.destinations.includes(columnIndex);
                return <div key={columnIndex} data-column={columnIndex} className={columnClasses}
                            style={{"--column-height": offsets[offsets.length - 1] ?? 0} as CSSProperties}
                            {...(isFocusableColumn ? {
                                tabIndex: 0, role: "button", "aria-label": t("emptyColumn", {number: columnIndex + 1}),
                                onKeyDown: onPress(() => store.columnClicked(columnIndex)),
                            } : {})}>
                    {column.map((card, index) => {
                        const dragged = pointer.isDragged(columnIndex, index);
                        const isMovable = !v.isShowingSolution && index >= v.movableRunStarts[columnIndex];
                        const classes = [
                            "spider-card",
                            isMovable ? "spider-card--movable" : "",
                            card.faceUp && !v.isShowingSolution && index < v.movableRunStarts[columnIndex] ? "spider-card--stuck" : "",
                            isSelected(columnIndex, index) ? "spider-card--selected" : "",
                            selected?.column === columnIndex && selected.index === index ? "spider-card--selected-first" : "",
                            dragged ? "spider-card--dragged" : "",
                        ].join(" ");
                        return <div key={card.id} data-index={index} data-card-id={card.id} data-rank={spiderRank(card.card)} className={classes}
                                    style={{
                                        top: `calc(var(--spider-card-h) * ${offsets[index]})`,
                                        // how far the selected run reaches below its first card, for its shadow
                                        "--selected-run-height": (offsets[offsets.length - 1] ?? 0) - offsets[index],
                                        transform: dragged ? `translate(${pointer.dragOffset.dx}px, ${pointer.dragOffset.dy}px)` : undefined,
                                    } as CSSProperties}
                                    {...(isMovable ? {
                                        tabIndex: 0, role: "button", "aria-pressed": isSelected(columnIndex, index),
                                        onKeyDown: (event: KeyboardEvent) => onCardKey(event, card.id, {column: columnIndex, index}),
                                    } : {})}>
                            <Face card={card.card} faceUp={card.faceUp}/>
                        </div>;
                    })}
                </div>;
            })}
        </div>
        {/* over the whole screen, so that its points are those of the screen; over the cards flying to their place */}
        <div className="spider-sparks"><Sparks ref={sparks}/></div>
        {isVictoryShown && v.isShowingSolution && <EndMessage onPlayAgain={() => onPlayAgain()} onMenu={() => onMenu()}
                                                              onReplay={v.canReplay ? () => store.replay() : undefined}>
            <h2>{t("solution.solved")}</h2>
            <p className="fs-5">{t("solution.yourTurn")}</p>
        </EndMessage>}
        {isVictoryShown && !v.isShowingSolution && <EndMessage onPlayAgain={() => onPlayAgain()} onMenu={() => onMenu()}
                                       onReplay={v.canReplay ? () => store.replay() : undefined}>
            <Fireworks/>
            <h2>{t("victory")}</h2>
            {victory ?? <p className="fs-4">{t("moves", {count: v.moveCount})}</p>}
        </EndMessage>}
        {v.isShowingSolution ? <TableActions statusRef={statusRef} actionsRef={actionsRef} status={<>
            {v.isSearchingSolution && <span className="fst-italic">{t("solution.searching")}</span>}
            {v.isSolutionMissing && <span className="fst-italic">{t("solution.missing")}</span>}
            {v.solutionStepCount > 0 && <span className="text-nowrap">
                {t("solution.step", {played: v.solutionPlayed, count: v.solutionStepCount})}
            </span>}
        </>}>
            {/* Next, the most used, in the corner (CLAUDE.md §5) */}
            <button className="btn table-action table-action--repeat" disabled={!v.canTakeBackStep} {...previousPress}>
                <FontAwesomeIcon icon={faBackwardStep}/>
                <span>{t("solution.previous")}</span>
            </button>
            <button className="btn table-action table-action--repeat" disabled={!v.canPlayNextStep} {...nextPress}>
                <FontAwesomeIcon icon={faForwardStep}/>
                <span>{t("solution.next")}</span>
            </button>
        </TableActions> : <TableActions statusRef={statusRef} actionsRef={actionsRef} status={<>
            {/* the hint names no destination: every possible one is shown, the solver cannot tell the best one for sure */}
            {v.hint?.kind === "move" && <span>{t("hintMove")}</span>}
            {v.selected !== null && v.hint?.kind !== "move" && <span>{t("chooseDestination")}</span>}
            {v.hint?.kind === "none" && <span className="fst-italic">{t("noUsefulMove")}</span>}
            {v.hint?.kind === "emptyColumn" && <span className="fst-italic">{t("useEmptyColumn")}</span>}
            {v.selected === null && v.hint?.kind !== "none" && v.hint?.kind !== "emptyColumn" &&
                <span className="text-nowrap">
                    {t("moves", {count: v.moveCount})}
                    {/* from the first move, unless the game was started before the time was measured */}
                    {showClock && v.isTimed && v.moveCount > 0 && !v.hasGameEnded && <> · <SpiderClock/></>}
                </span>}
        </>}>
            {/* from the least used to the most used, Undo in the corner (CLAUDE.md §5) */}
            {v.seed !== null && <button className="btn table-action" disabled={!v.canShowSolution} aria-haspopup="dialog"
                                        onClick={() => setSolutionAsked(true)}>
                <FontAwesomeIcon icon={faRoute}/>
                <span>{t("solution.button")}</span>
            </button>}
            <button className="btn table-action" disabled={v.hasGameEnded} aria-haspopup="dialog"
                    onClick={() => setPositionsOpen(true)}>
                <FontAwesomeIcon icon={faBookmark}/>
                <span>{t("positions.button")}</span>
            </button>
            <button className="btn table-action" disabled={v.hasGameEnded}
                    onClick={() => store.hint()}>
                <FontAwesomeIcon icon={faLightbulb}/>
                <span>{t("hint")}</span>
            </button>
            <button className="btn table-action table-action--repeat" disabled={!v.canUndo} {...undoPress}>
                <FontAwesomeIcon icon={faRotateLeft}/>
                <span>{t("undo")}</span>
            </button>
        </TableActions>}
        {isSolutionAsked && <SpiderSolutionConfirm onConfirm={() => {
            setSolutionAsked(false);
            store.showSolution();
        }} onClose={() => setSolutionAsked(false)}/>}
        {arePositionsOpen && <SpiderPositions positions={v.positions} replaced={v.replacedPosition}
                                              onSave={() => store.savePosition(Date.now())}
                                              onRestore={index => {
                                                  setPositionsOpen(false);
                                                  store.restorePosition(index);
                                              }}
                                              onDelete={index => store.deletePosition(index)}
                                              onClose={() => setPositionsOpen(false)}/>}
    </div>;
};
