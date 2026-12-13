import {type CSSProperties, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faForward, faHandPointer, faRobot} from "@fortawesome/free-solid-svg-icons";

import type {EightsGameStore} from "./game.component.store.ts";
import {selectors} from "./game.component.selectors.ts";
import {useValues} from "@cardgames/table-kit/state/store.ts";
import {COMPUTER_SEAT} from "./game.component.state.ts";
import {eightsLayout} from "@cardgames/table-kit/hand-table/hand-table.layout.ts";
import {useMeasure} from "@cardgames/table-kit/hooks/useMeasure.ts";
import {AnimatedCardView, type LayoutState} from "@cardgames/cards/AnimatedCardView.tsx";
import {isCompactWidth} from "@cardgames/cards/card-size.ts";
import {useCardName} from "@cardgames/cards/useCardName.ts";
import {Fireworks} from "@cardgames/table-kit/fireworks/Fireworks.tsx";
import {CryingFace} from "@cardgames/table-kit/crying-face/CryingFace.tsx";
import {EndMessage} from "@cardgames/table-kit/end-message/EndMessage.tsx";
import {TableActions} from "@cardgames/table-kit/navigation/TableActions.tsx";
import {type Card, type CardPlacement, SUITS, type Suit} from "@cardgames/game-api/deck.model.ts";
import {isEight} from "../../domain/eights.model.ts";

const SUIT_SYMBOLS: Record<Suit, string> = {S: "♠", H: "♥", D: "♦", C: "♣"};
const isRed = (suit: Suit) => suit === "H" || suit === "D";
// the tilt of the other piles (CLAUDE.md §4)
const MESSY_LEVEL = 6;
// the cards are dealt one after the other
const DEAL_STAGGER_MS = 25;

type GameProps = { store: EightsGameStore, onPlayAgain: () => void, onMenu: () => void };

export const Game = (props: GameProps) => {
    const v = useValues(props.store, selectors);
    return v.isDealt ? <Table key={v.seatCount} {...props}/> : null;
};

type Placed = { card: Card, placement: CardPlacement };

const Table = ({store, onPlayAgain, onMenu}: GameProps) => {
    const v = useValues(store, selectors);
    const {t} = useTranslation();
    const cardName = useCardName();
    const tableRef = useRef<HTMLDivElement>(null);
    // the eight waiting for its suit to be named
    const [eight, setEight] = useState<Card | null>(null);
    const size = useMeasure(() => {
        const rect = tableRef.current?.getBoundingClientRect();
        return rect ? {width: rect.width, height: rect.height} : null;
    }, [tableRef]);
    const game = v.game;
    const layout = useMemo(() => size && size.width > 0 ? eightsLayout(size.width, size.height, v.seatCount, v.viewer, v.hand.length) : null,
        [size, v.seatCount, v.viewer, v.hand.length]);
    const layoutState: LayoutState | null = useMemo(() => {
        if (!layout) return null;
        const corner = ({x, y}: { x: number, y: number }) => ({left: x - layout.cardWidth / 2, top: y - layout.cardHeight / 2});
        const stackLocations: LayoutState["stackLocations"] = {stock: corner(layout.stock), discard: corner(layout.discard)};
        layout.opponents.forEach(({seat, at}) => {
            stackLocations[`seat${seat}`] = corner(at);
        });
        layout.hand.forEach((at, index) => {
            stackLocations[`hand${index}`] = corner(at);
        });
        return {table: {left: 0, top: 0}, stackLocations};
    }, [layout]);

    // every card in its place: the stock and the hands of the others face down, the discard pile and the hand at the bottom face up.
    // The hand comes last, from the left, so that each card covers the one on its left.
    const cards: Placed[] = useMemo(() => {
        if (game === null) return [];
        const placed = (card: Card, stackLocation: string, stackIndex: number, index: number, faceUp: boolean): Placed =>
            ({card, placement: {faceUp, stackLocation, stackIndex, index, messyLevel: MESSY_LEVEL}});
        return [
            ...game.stock.map((card, index) => placed(card, "stock", 1, index, false)),
            ...game.discard.map((card, index) => placed(card, "discard", 2, index, true)),
            ...game.hands.flatMap((hand, seat) => seat === v.viewer ? [] : hand.map((card, index) => placed(card, `seat${seat}`, 1, index, v.hasGameEnded))),
            ...v.hand.map((card, index) => placed(card, `hand${index}`, 3, 0, v.isHandVisible)),
        ];
    }, [game, v.viewer, v.hand, v.isHandVisible, v.hasGameEnded]);

    const seatName = (seat: number) => {
        const name = v.playerNames[seat];
        if (name) return name;
        if (v.isSolo) return seat === COMPUTER_SEAT ? t("computer") : t("battleStatus.you");
        return t("playerNumber", {number: seat + 1});
    };
    // alone against the computer, the texts speak to the player
    const toYou = v.isSolo && !v.playerNames[0];

    const onCardClicked = (card: Card) => {
        if (!v.playableCards.includes(card)) return;
        if (isEight(card)) setEight(card);
        else store.playCard(card);
    };
    const onSuitChosen = (suit: Suit) => {
        if (eight !== null) store.playCard(eight, suit);
        setEight(null);
    };

    const suitText = SUIT_SYMBOLS[v.suit];
    const status = () => {
        if (v.hasGameEnded) return null;
        if (v.isWaitingForHandover) return t("eightsStatus.handover", {name: seatName(v.turn)});
        const asked = v.isSuitNamed ? ` · ${t("eightsStatus.suitAsked", {suit: suitText})}` : "";
        if (v.isComputerTurn) {
            const last = v.lastMove;
            if (last?.seat === COMPUTER_SEAT && last.type === "draw") return t("eightsStatus.computerDrew") + asked;
            return t("eightsStatus.computerPlays") + asked;
        }
        const context = toYou ? "you" : undefined;
        const name = seatName(v.turn);
        // what the computer did last, before the player's turn
        const computerDid = v.isSolo && v.lastMove?.seat === COMPUTER_SEAT
            ? (v.lastMove.type === "play" ? null : t(`eightsStatus.computer_${v.lastMove.type}`))
            : null;
        const what = v.drawn !== null && v.playableCards.length > 0 ? t("eightsStatus.playDrawn", {name, context})
            : v.playableCards.length > 0 ? t("eightsStatus.play", {name, context})
                : v.canDraw ? t("eightsStatus.draw", {name, context})
                    : t("eightsStatus.pass", {name, context});
        return [computerDid, what].filter(Boolean).join(" · ") + asked;
    };

    const compact = layout !== null && isCompactWidth(layout.cardWidth);
    return <>
        <div ref={tableRef} className="eights-table" style={layout ? {"--eights-card-w": `${layout.cardWidth}px`} as CSSProperties : undefined}>
            <div className="eights-cards">
                {layoutState && cards.map((c, order) =>
                    <AnimatedCardView key={c.card} card={c.card} placement={c.placement} layoutState={layoutState}
                                      entry={v.isRestored ? "inPlace" : order * DEAL_STAGGER_MS}
                                      compact={compact}
                                      dimmed={v.canHumanPlay && c.placement.stackLocation.startsWith("hand") && !v.playableCards.includes(c.card)}/>)}
                {layout && <>
                    {/* the names of the other players, under their hand, the one whose turn it is in light */}
                    {layout.opponents.map(({seat, at}) =>
                        <div key={seat} className={`eights-seat${v.turn === seat && !v.hasGameEnded ? " eights-seat--turn" : ""}`}
                             style={{left: at.x, top: at.y + layout.cardHeight / 2 + 4, maxWidth: layout.labelWidth, "--seat-color": `var(--app-seat-${seat})`} as CSSProperties}>
                            <i className="seat-dot" aria-hidden="true"/>
                            {v.isSolo && seat === COMPUTER_SEAT && <FontAwesomeIcon icon={faRobot}/>}
                            <span className="eights-seat-name">{seatName(seat)}</span>
                            <span className="eights-seat-count">{t("battleEnd.cards", {count: v.handCounts[seat] ?? 0})}</span>
                        </div>)}
                    {/* the stock: a tap draws a card */}
                    <button type="button" className="eights-place" disabled={!v.canDraw}
                            style={{left: layout.stock.x, top: layout.stock.y}}
                            aria-label={t("eightsStatus.drawAction", {count: v.stockCount})}
                            onClick={() => store.draw()}/>
                    {/* the suit to follow, named with the eight on top */}
                    {v.isSuitNamed && <span className={`eights-suit${isRed(v.suit) ? " eights-suit--red" : ""}`}
                                            style={{left: layout.discard.x + layout.cardWidth / 2, top: layout.discard.y - layout.cardHeight / 2}}
                                            aria-label={t("eightsStatus.suitAsked", {suit: t(`cardNames.suits.${v.suit}`)})}>
                        {suitText}
                    </span>}
                    {/* each card of the hand: a tap lays it */}
                    {v.isHandVisible && v.hand.map((card, index) => {
                        const at = layout.hand[index];
                        const isLast = index === v.hand.length - 1;
                        const width = isLast || layout.handStep >= layout.cardWidth ? layout.cardWidth : layout.handStep;
                        return <button key={card} type="button" className="eights-hand-card"
                                       style={{left: at.x - layout.cardWidth / 2, top: at.y - layout.cardHeight / 2, width}}
                                       aria-label={cardName(card)} disabled={!v.playableCards.includes(card)}
                                       onClick={() => onCardClicked(card)}/>;
                    })}
                </>}
            </div>
            {/* the suit named with an eight */}
            {eight !== null && <div className="eights-panel" role="dialog" aria-label={t("eightsStatus.chooseSuit")}>
                <p>{t("eightsStatus.chooseSuit")}</p>
                <div className="eights-suits">
                    {SUITS.map(suit => <button key={suit} type="button" className={`btn eights-suit-choice${isRed(suit) ? " eights-suit--red" : ""}`}
                                               aria-label={t(`cardNames.suits.${suit}`)} onClick={() => onSuitChosen(suit)}>
                        {SUIT_SYMBOLS[suit]}
                    </button>)}
                </div>
                <button type="button" className="btn btn-outline-primary" onClick={() => setEight(null)}>{t("close")}</button>
            </div>}
            {/* between humans, the device goes to the next player, who shows their hand */}
            {v.isWaitingForHandover && <div className="eights-panel" style={{"--seat-color": `var(--app-seat-${v.turn})`} as CSSProperties}>
                <p className="eights-handover-name"><i className="seat-dot" aria-hidden="true"/> {t("eightsStatus.turnOf", {name: seatName(v.turn)})}</p>
                <p>{t("eightsStatus.handoverHint")}</p>
                <button type="button" className="btn btn-lg btn-primary" onClick={() => store.showHand()}>
                    <FontAwesomeIcon icon={faHandPointer}/> {t("eightsStatus.showHand")}
                </button>
            </div>}
        </div>
        <TableActions status={status()}>
            <button className="btn table-action" disabled={!v.canPass} onClick={() => store.pass()}>
                <FontAwesomeIcon icon={faForward}/>
                <span>{t("eightsStatus.passAction")}</span>
            </button>
        </TableActions>
        {v.hasGameEnded && v.winner !== null && <EndMessage onPlayAgain={() => onPlayAgain()} onMenu={() => onMenu()}>
            {v.isSolo && v.winner === COMPUTER_SEAT
                ? <>
                    <CryingFace/>
                    <h2>{t("battleEnd.computerWon")}</h2>
                </>
                : <>
                    <Fireworks/>
                    <h2>{toYou && v.winner === 0 ? t("battleEnd.youWon") : t("battleEnd.playerWon", {name: seatName(v.winner)})}</h2>
                </>}
            {/* the cards left to each of the others */}
            <p className="fs-5">{v.handCounts.flatMap((count, seat) => seat === v.winner ? [] : [t("battleEnd.cardsOf", {name: seatName(seat), count})]).join(" · ")}</p>
        </EndMessage>}
    </>;
};
