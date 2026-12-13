import {type CSSProperties, useMemo, useRef} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCheck, faHandPointer} from "@fortawesome/free-solid-svg-icons";

import type {PouilleuxGameStore} from "./game.component.store.ts";
import {selectors} from "./game.component.selectors.ts";
import {useValues} from "@cardgames/table-kit/state/store.ts";
import {pouilleuxLayout} from "./game.component.layout.ts";
import {useMeasure} from "@cardgames/table-kit/hooks/useMeasure.ts";
import {AnimatedCardView, type LayoutState} from "@cardgames/cards/AnimatedCardView.tsx";
import {isCompactWidth} from "@cardgames/cards/card-size.ts";
import {useCardName} from "@cardgames/cards/useCardName.ts";
import {Fireworks} from "@cardgames/table-kit/fireworks/Fireworks.tsx";
import {CryingFace} from "@cardgames/table-kit/crying-face/CryingFace.tsx";
import {EndMessage} from "@cardgames/table-kit/end-message/EndMessage.tsx";
import {TableActions} from "@cardgames/table-kit/navigation/TableActions.tsx";
import type {Card, CardPlacement} from "@cardgames/game-api/deck.model.ts";
import {isPair} from "../../domain/pouilleux.model.ts";

// the tilt of the other piles (CLAUDE.md §4)
const MESSY_LEVEL = 6;
// the cards are dealt one after the other
const DEAL_STAGGER_MS = 20;

type GameProps = { store: PouilleuxGameStore, onPlayAgain: () => void, onMenu: () => void };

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
    const size = useMeasure(() => {
        const rect = tableRef.current?.getBoundingClientRect();
        return rect ? {width: rect.width, height: rect.height} : null;
    }, [tableRef]);
    const game = v.game;
    // the hand to draw from opens in a fan in the middle, before the draw, unless it is the one at the bottom
    // (a computer draws from the player)
    const drawFrom = v.target !== null && v.target !== v.viewer && !v.hasDrawn && !v.hasGameEnded && !v.isWaitingForHandover ? v.target : null;
    const drawLength = drawFrom === null ? 0 : v.handCounts[drawFrom] ?? 0;
    // the card the player at the bottom has just drawn stands out of their hand until their turn ends
    const drawn = v.lastDraw !== null && v.lastDraw.by === v.viewer && v.lastDraw.by === v.turn && v.hasDrawn && v.isHandVisible ? v.lastDraw.card : null;
    const layout = useMemo(() => size && size.width > 0 ? pouilleuxLayout(size.width, size.height, v.seatCount, v.viewer, v.hand.length, drawLength) : null,
        [size, v.seatCount, v.viewer, v.hand.length, drawLength]);
    const layoutState: LayoutState | null = useMemo(() => {
        if (!layout) return null;
        const corner = ({x, y}: { x: number, y: number }) => ({left: x - layout.cardWidth / 2, top: y - layout.cardHeight / 2});
        const stackLocations: LayoutState["stackLocations"] = {pairs: corner(layout.pairs)};
        layout.opponents.forEach(({seat, at}) => {
            stackLocations[`seat${seat}`] = corner(at);
        });
        layout.hand.forEach((at, index) => {
            stackLocations[`hand${index}`] = corner(at);
            stackLocations[`out${index}`] = corner({x: at.x, y: at.y - layout.standOut});
        });
        layout.drawFrom.forEach((at, index) => {
            stackLocations[`draw${index}`] = corner(at);
        });
        return {table: {left: 0, top: 0}, stackLocations};
    }, [layout]);

    // every card in its place: the pairs face up, the hands of the others face down, the hand at the bottom face up
    const cards: (Placed & { raised: boolean })[] = useMemo(() => {
        if (game === null) return [];
        const placed = (card: Card, stackLocation: string, stackIndex: number, index: number, faceUp: boolean, messyLevel = MESSY_LEVEL, angle?: number) =>
            ({card, raised: false, placement: {faceUp, stackLocation, stackIndex, index, messyLevel, angle}});
        return [
            ...game.pairs.flat().map((card, index) => placed(card, "pairs", 1, index, true)),
            ...game.hands.flatMap((hand, seat) => {
                if (seat === v.viewer) return [];
                if (seat === drawFrom) return hand.map((card, index) => placed(card, `draw${index}`, 2, 0, false, 0, layout?.drawFrom[index]?.angle));
                return hand.map((card, index) => placed(card, `seat${seat}`, 1, index, v.hasGameEnded));
            }),
            ...v.hand.map((card, index) => ({
                ...placed(card, card === drawn ? `out${index}` : `hand${index}`, 3, 0, v.isHandVisible),
                raised: card === v.selected,
            })),
        ];
    }, [game, v.viewer, v.hand, v.isHandVisible, v.hasGameEnded, v.selected, drawFrom, drawn, layout]);

    // a card of the hand touched: the second card of a pair lays the pair down
    const onHandCard = (card: Card) => {
        if (v.selected !== null && v.selected !== card && isPair(v.selected, card)) store.layPair(v.selected, card);
        else store.selectCard(card);
    };

    // the computers are numbered when there are several of them
    const computerNumbers = useMemo(() => {
        let count = 0;
        return v.seats.map(seat => seat === "computer" ? ++count : null);
    }, [v.seats]);
    const computerCount = computerNumbers.filter(number => number !== null).length;
    const seatName = (seat: number) => {
        const computer = computerNumbers[seat];
        if (computer !== null) return computerCount > 1 ? t("computerNumber", {number: computer}) : t("computer");
        const name = v.playerNames[seat];
        if (name) return name;
        if (v.isSingleHuman) return t("battleStatus.you");
        return t("playerNumber", {number: seat + 1});
    };
    // a single human without a name: the texts speak to them
    const toYou = (seat: number) => v.isSingleHuman && seat === v.viewer && !v.playerNames[seat];
    const speaking = (seat: number) => toYou(seat) || (!v.isSingleHuman && seat === v.viewer && v.isHandVisible) ? "you" : undefined;

    const status = () => {
        if (v.hasGameEnded) return null;
        if (v.isWaitingForHandover) return t("eightsStatus.handover", {name: seatName(v.turn)});
        if (v.isNotAPair) return t("pouilleuxStatus.notAPair");
        if (v.selected !== null) return t("pouilleuxStatus.selected");
        const last = v.lastDraw;
        // the card taken from the player at the bottom, as long as the one who took it plays
        const taken = last !== null && last.card !== null && last.from === v.viewer && last.by === v.turn && v.hasDrawn
            ? t("pouilleuxStatus.drewFromYou", {name: seatName(last.by), card: cardName(last.card)}) : null;
        if (v.isComputerTurn) return [taken, t("pouilleuxStatus.computerPlays", {name: seatName(v.turn)})].filter(Boolean).join(" · ");
        if (!v.isViewerTurn) return [taken, t("pouilleuxStatus.turnOf", {name: seatName(v.turn)})].filter(Boolean).join(" · ");
        if (v.hasDrawn && drawn !== null) return t("pouilleuxStatus.drew", {card: cardName(drawn), name: seatName(v.viewer), context: speaking(v.viewer)});
        // the first turn of the player: their hand still holds the pairs of the deal
        const firstTurn = (v.pairCounts[v.viewer] ?? 0) === 0 && v.canLayPairs;
        return t(firstTurn ? "pouilleuxStatus.firstTurn" : "pouilleuxStatus.draw",
            {name: seatName(v.viewer), from: v.target === null ? "" : seatName(v.target), context: speaking(v.viewer)});
    };

    const compact = layout !== null && isCompactWidth(layout.cardWidth);
    const handStep = layout?.handStep ?? 0;
    return <>
        <div ref={tableRef} className="eights-table" style={layout ? {"--eights-card-w": `${layout.cardWidth}px`} as CSSProperties : undefined}>
            <div className="eights-cards">
                {layoutState && cards.map((c, order) =>
                    <AnimatedCardView key={c.card} card={c.card} placement={c.placement} layoutState={layoutState} raised={c.raised}
                                      entry={v.isRestored ? "inPlace" : order * DEAL_STAGGER_MS} compact={compact}/>)}
                {layout && <>
                    {/* the names of the other players, under their place at the top, also when their hand is open in the fan;
                        the one whose turn it is, and the one to draw from, in light */}
                    {layout.opponents.map(({seat, at}) =>
                        <div key={seat} className={["eights-seat", "pouilleux-seat", v.turn === seat && !v.hasGameEnded && "eights-seat--turn", seat === drawFrom && "eights-seat--target"].filter(Boolean).join(" ")}
                             style={{left: at.x, top: at.y + layout.cardHeight / 2 + 4, maxWidth: layout.labelWidth, "--seat-color": `var(--app-seat-${seat})`} as CSSProperties}>
                            <span className="pouilleux-seat-name"><i className="seat-dot" aria-hidden="true"/> {seatName(seat)}</span>
                            {/* the number of cards alone, under the name when both do not fit */}
                            {(v.handCounts[seat] ?? 0) === 0
                                ? <span className="eights-seat-count">{t("pouilleuxStatus.out")}</span>
                                : <span className="eights-seat-count" aria-label={t("battleEnd.cards", {count: v.handCounts[seat] ?? 0})}>{v.handCounts[seat]}</span>}
                        </div>)}
                    {/* the pairs laid down */}
                    {v.pairCounts.some(count => count > 0) &&
                        <div className="eights-seat pouilleux-pairs" style={{left: layout.pairs.x, top: layout.pairs.y + layout.cardHeight / 2 + 4}}>
                            {t("pouilleuxStatus.pairs", {count: v.pairCounts.reduce((sum, count) => sum + count, 0)})}
                        </div>}
                    {/* each card of the fan to draw from, turned as the card: a tap draws it */}
                    {drawFrom !== null && layout.drawFrom.map((at, index) =>
                        <button key={index} type="button" className="eights-hand-card pouilleux-fan-card"
                                style={{left: at.x - layout.cardWidth / 2, top: at.y - layout.cardHeight / 2, width: layout.cardWidth, transform: `rotate(${at.angle}deg)`}}
                                aria-label={t("pouilleuxStatus.drawAction", {number: index + 1, name: seatName(drawFrom)})}
                                disabled={!v.canDraw}
                                onClick={() => store.draw(index)}/>)}
                    {/* each card of the hand at the bottom: two cards that make a pair are laid down */}
                    {v.isHandVisible && v.hand.map((card, index) => {
                        const at = layout.hand[index];
                        const isLast = index === v.hand.length - 1;
                        const width = isLast || handStep >= layout.cardWidth ? layout.cardWidth : handStep;
                        const top = at.y - layout.cardHeight / 2 - (card === drawn ? layout.standOut : 0);
                        return <button key={card} type="button" className="eights-hand-card"
                                       style={{left: at.x - layout.cardWidth / 2, top, width}}
                                       aria-label={cardName(card)} aria-pressed={card === v.selected}
                                       disabled={!v.canLayPairs}
                                       onClick={() => onHandCard(card)}/>;
                    })}
                </>}
            </div>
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
            <button className="btn table-action" disabled={!v.canEndTurn} onClick={() => store.endTurn()}>
                <FontAwesomeIcon icon={faCheck}/>
                <span>{t("pouilleuxStatus.endTurn")}</span>
            </button>
        </TableActions>
        {v.hasGameEnded && v.loser !== null && <EndMessage onPlayAgain={() => onPlayAgain()} onMenu={() => onMenu()}>
            {v.isSingleHuman && v.loser === v.viewer
                ? <>
                    <CryingFace/>
                    <h2>{t("pouilleuxEnd.youLost")}</h2>
                </>
                : <>
                    <Fireworks/>
                    <h2>{v.isSingleHuman && !v.playerNames[v.viewer] ? t("battleEnd.youWon") : t("pouilleuxEnd.loser", {name: seatName(v.loser)})}</h2>
                </>}
            <p className="fs-5">{v.isSingleHuman && v.loser !== v.viewer ? t("pouilleuxEnd.keptBy", {name: seatName(v.loser)}) : t("pouilleuxEnd.kept")}</p>
        </EndMessage>}
    </>;
};
