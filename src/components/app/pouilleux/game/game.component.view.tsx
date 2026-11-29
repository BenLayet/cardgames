import {useSofter} from "@softer-components/redux-adapter";
import {type CSSProperties, useMemo, useRef} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faHandPointer, faRobot} from "@fortawesome/free-solid-svg-icons";

import type {GameContract} from "./game.component.ts";
import {COMPUTER_SEAT} from "./game.component.state.ts";
import {pouilleuxLayout} from "./game.component.layout.ts";
import {useMeasure} from "../../../../hooks/useMeasure.ts";
import {AnimatedCardView, type LayoutState} from "../../../card/AnimatedCardView.tsx";
import {isCompactWidth} from "../../../card/card-size.ts";
import {useCardName} from "../../../card/useCardName.ts";
import {Fireworks} from "../../../fireworks/Fireworks.tsx";
import {Tomatoes} from "../../../tomatoes/Tomatoes.tsx";
import {EndMessage} from "../../../end-message/EndMessage.tsx";
import {TableActions} from "../../../navigation/TableActions.tsx";
import type {Card, CardPlacement} from "../../../../model/deck.model.ts";

// the tilt of the other piles (CLAUDE.md §4)
const MESSY_LEVEL = 6;
// the cards are dealt one after the other
const DEAL_STAGGER_MS = 20;

export const View = ({path = ""}) => {
    const [v] = useSofter<GameContract>(path);
    return v.isDealt ? <Table key={v.seatCount} path={path}/> : null;
};

type Placed = { card: Card, placement: CardPlacement };

const Table = ({path}: { path: string }) => {
    const [v, d] = useSofter<GameContract>(path);
    const {t} = useTranslation();
    const cardName = useCardName();
    const tableRef = useRef<HTMLDivElement>(null);
    const size = useMeasure(() => {
        const rect = tableRef.current?.getBoundingClientRect();
        return rect ? {width: rect.width, height: rect.height} : null;
    }, [tableRef]);
    const game = v.game;
    // the hand to draw from lies in the middle, unless it is the one at the bottom (the computer draws from the player)
    const drawFrom = v.target !== null && v.target !== v.viewer && !v.hasGameEnded ? v.target : null;
    const drawLength = drawFrom === null ? 0 : v.handCounts[drawFrom] ?? 0;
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
        });
        layout.drawFrom.forEach((at, index) => {
            stackLocations[`draw${index}`] = corner(at);
        });
        return {table: {left: 0, top: 0}, stackLocations};
    }, [layout]);

    // every card in its place: the pairs face up, the hands of the others face down, the hand at the bottom face up
    const cards: Placed[] = useMemo(() => {
        if (game === null) return [];
        const placed = (card: Card, stackLocation: string, stackIndex: number, index: number, faceUp: boolean): Placed =>
            ({card, placement: {faceUp, stackLocation, stackIndex, index, messyLevel: MESSY_LEVEL}});
        return [
            ...game.pairs.flat().map((card, index) => placed(card, "pairs", 1, index, true)),
            ...game.hands.flatMap((hand, seat) => {
                if (seat === v.viewer) return [];
                if (seat === drawFrom) return hand.map((card, index) => placed(card, `draw${index}`, 2, 0, false));
                return hand.map((card, index) => placed(card, `seat${seat}`, 1, index, v.hasGameEnded));
            }),
            ...v.hand.map((card, index) => placed(card, `hand${index}`, 3, 0, v.isHandVisible)),
        ];
    }, [game, v.viewer, v.hand, v.isHandVisible, v.hasGameEnded, drawFrom]);

    const seatName = (seat: number) => {
        const name = v.playerNames[seat];
        if (name) return name;
        if (v.isSolo) return seat === COMPUTER_SEAT ? t("computer") : t("battleStatus.you");
        return t("playerNumber", {number: seat + 1});
    };
    // alone against the computer, the texts speak to the player
    const toYou = v.isSolo && !v.playerNames[0];
    // and of the computer
    const byComputer = (seat: number) => v.isSolo && seat === COMPUTER_SEAT && !v.playerNames[seat] ? "computer" : undefined;

    const status = () => {
        if (v.hasGameEnded) return null;
        if (v.isWaitingForHandover) return t("eightsStatus.handover", {name: seatName(v.turn)});
        // what the last draw did, as the player at the bottom may know it
        const last = v.lastDraw;
        const lastText = last === null ? null
            : last.card !== null && last.paired ? t("pouilleuxStatus.paired", {name: seatName(last.by), card: cardName(last.card), context: last.by === v.viewer && (toYou || !v.isSolo) ? "you" : byComputer(last.by)})
                : last.card !== null && last.by === v.viewer ? t("pouilleuxStatus.youDrew", {card: cardName(last.card)})
                    : last.card !== null && last.from === v.viewer ? t("pouilleuxStatus.drewFromYou", {name: seatName(last.by), card: cardName(last.card), context: byComputer(last.by)})
                        : null;
        const what = v.isComputerTurn ? t("pouilleuxStatus.computerDraws")
            : v.target === null ? null
                : t("pouilleuxStatus.draw", {name: seatName(v.turn), from: seatName(v.target), context: toYou ? "you" : undefined});
        return [lastText, what].filter(Boolean).join(" · ");
    };

    const compact = layout !== null && isCompactWidth(layout.cardWidth);
    return <>
        <div ref={tableRef} className="eights-table" style={layout ? {"--eights-card-w": `${layout.cardWidth}px`} as CSSProperties : undefined}>
            <div className="eights-cards">
                {layoutState && cards.map((c, order) =>
                    <AnimatedCardView key={c.card} card={c.card} placement={c.placement} layoutState={layoutState}
                                      entry={v.isRestored ? "inPlace" : order * DEAL_STAGGER_MS} compact={compact}/>)}
                {layout && <>
                    {/* the names of the other players, under their hand; the one whose turn it is, and the one to draw from, in light */}
                    {layout.opponents.map(({seat, at}) => {
                        // the name of the player to draw from goes under their hand, in the middle
                        const fan = seat === drawFrom && layout.drawFrom.length > 0 ? layout.drawFrom : null;
                        const left = fan ? (fan[0].x + fan[fan.length - 1].x) / 2 : at.x;
                        const top = (fan ? fan[0].y : at.y) + layout.cardHeight / 2 + 4;
                        const maxWidth = fan ? fan[fan.length - 1].x - fan[0].x + layout.cardWidth : layout.labelWidth;
                        return <div key={seat} className={["eights-seat", v.turn === seat && !v.hasGameEnded && "eights-seat--turn", seat === drawFrom && "eights-seat--target"].filter(Boolean).join(" ")}
                             style={{left, top, maxWidth, "--seat-color": `var(--app-seat-${seat})`} as CSSProperties}>
                            <i className="seat-dot" aria-hidden="true"/>
                            {v.isSolo && seat === COMPUTER_SEAT && <FontAwesomeIcon icon={faRobot}/>}
                            <span className="eights-seat-name">{seatName(seat)}</span>
                            <span className="eights-seat-count">{(v.handCounts[seat] ?? 0) === 0 ? t("pouilleuxStatus.out") : t("battleEnd.cards", {count: v.handCounts[seat] ?? 0})}</span>
                        </div>;
                    })}
                    {/* the pairs laid down */}
                    {v.pairCounts.some(count => count > 0) &&
                        <div className="eights-seat pouilleux-pairs" style={{left: layout.pairs.x, top: layout.pairs.y + layout.cardHeight / 2 + 4}}>
                            {t("pouilleuxStatus.pairs", {count: v.pairCounts.reduce((sum, count) => sum + count, 0)})}
                        </div>}
                    {/* each card of the hand to draw from: a tap draws it */}
                    {drawFrom !== null && layout.drawFrom.map((at, index) => {
                        const isLast = index === layout.drawFrom.length - 1;
                        const width = isLast || layout.drawStep >= layout.cardWidth ? layout.cardWidth : layout.drawStep;
                        return <button key={index} type="button" className="eights-hand-card"
                                       style={{left: at.x - layout.cardWidth / 2, top: at.y - layout.cardHeight / 2, width}}
                                       aria-label={t("pouilleuxStatus.drawAction", {number: index + 1, name: seatName(drawFrom)})}
                                       disabled={!v.canHumanPlay}
                                       onClick={() => d.drawRequested(index)}/>;
                    })}
                    {/* the hand at the bottom, for a screen reader */}
                    {v.isHandVisible && <ul className="visually-hidden" aria-label={t("pouilleuxStatus.yourHand")}>
                        {v.hand.map(card => <li key={card}>{cardName(card)}</li>)}
                    </ul>}
                </>}
            </div>
            {/* between humans, the device goes to the next player, who shows their hand */}
            {v.isWaitingForHandover && <div className="eights-panel" style={{"--seat-color": `var(--app-seat-${v.turn})`} as CSSProperties}>
                <p className="eights-handover-name"><i className="seat-dot" aria-hidden="true"/> {t("eightsStatus.turnOf", {name: seatName(v.turn)})}</p>
                <p>{t("eightsStatus.handoverHint")}</p>
                <button type="button" className="btn btn-lg btn-primary" onClick={() => d.handShown()}>
                    <FontAwesomeIcon icon={faHandPointer}/> {t("eightsStatus.showHand")}
                </button>
            </div>}
        </div>
        <TableActions status={status()}/>
        {v.hasGameEnded && v.loser !== null && <EndMessage onPlayAgain={() => d.playAgainRequested()} onMenu={() => d.menuRequested()}>
            {v.isSolo && v.loser === 0
                ? <>
                    <h2>{t("pouilleuxEnd.youLost")}</h2>
                    <Tomatoes/>
                </>
                : <>
                    <Fireworks/>
                    <h2>{v.isSolo ? t("battleEnd.youWon") : t("pouilleuxEnd.loser", {name: seatName(v.loser)})}</h2>
                </>}
            <p className="fs-5">{v.isSolo && v.loser === COMPUTER_SEAT ? t("pouilleuxEnd.computerKept") : t("pouilleuxEnd.kept")}</p>
        </EndMessage>}
    </>;
};
