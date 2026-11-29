import {type CSSProperties, useMemo, useRef} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faForward, faHandPointer} from "@fortawesome/free-solid-svg-icons";

import type {__Name__GameStore} from "./game.component.store.ts";
import {selectors} from "./game.component.selectors.ts";
import {tableLayout} from "./game.component.layout.ts";
import {useValues} from "@cardgames/table-kit/state/store.ts";
import {useMeasure} from "@cardgames/table-kit/hooks/useMeasure.ts";
import {AnimatedCardView, type LayoutState} from "@cardgames/cards/AnimatedCardView.tsx";
import {isCompactWidth} from "@cardgames/cards/card-size.ts";
import {Fireworks} from "@cardgames/table-kit/fireworks/Fireworks.tsx";
import {EndMessage} from "@cardgames/table-kit/end-message/EndMessage.tsx";
import {TableActions} from "@cardgames/table-kit/navigation/TableActions.tsx";

// the cards leave the stock one after the other when they are dealt
const DEAL_STAGGER_MS = 8;

type GameProps = { store: __Name__GameStore, onPlayAgain: () => void, onMenu: () => void };

export const Game = ({store, onPlayAgain, onMenu}: GameProps) => {
    const v = useValues(store, selectors);
    const {t} = useTranslation();
    const tableRef = useRef<HTMLDivElement>(null);
    const size = useMeasure(() => {
        const rect = tableRef.current?.getBoundingClientRect();
        return rect ? {width: rect.width, height: rect.height} : null;
    }, [tableRef]);
    const layout = useMemo(() => size && size.width > 0 ? tableLayout(v.seatCount, size.width, size.height) : null, [size, v.seatCount]);
    // the stacks are placed from the top left corner of the table
    const layoutState: LayoutState | null = useMemo(() => {
        if (!layout) return null;
        const stackLocations: LayoutState["stackLocations"] = {stock: {left: layout.stock.x, top: layout.stock.y}};
        layout.piles.forEach(({x, y}, seat) => {
            stackLocations[`pile${seat}`] = {left: x, top: y};
        });
        return {table: {left: 0, top: 0}, stackLocations};
    }, [layout]);

    if (!v.isDealt) return null;
    const seatName = (seat: number) => v.playerNames[seat] ?? t("playerNumber", {number: seat + 1});
    // everything the game says to the players goes on the status line (CLAUDE.md §5)
    const status = v.hasGameEnded ? null : t("__name__Status.turnOf", {name: seatName(v.turn)});

    return <>
        <div ref={tableRef} className="__folder__-table"
             style={layout ? {"--__folder__-card-w": `${layout.cardWidth}px`} as CSSProperties : undefined}>
            <div className="__folder__-cards">
                {layoutState && v.cardsWithLocation.map(c =>
                    <AnimatedCardView key={c.card} card={c.card} placement={c.placement} layoutState={layoutState}
                                      entry={v.isRestored || c.placement.stackLocation !== "stock" ? "inPlace" : c.placement.index * DEAL_STAGGER_MS}
                                      compact={layout !== null && isCompactWidth(layout.cardWidth)}/>)}
            </div>
            {layout?.piles.map(({x, y}, seat) =>
                <span key={seat} className={`__folder__-seat${seat === v.turn && !v.hasGameEnded ? " __folder__-seat--turn" : ""}`}
                      style={{left: x, top: y + layout.cardHeight + 8, width: layout.cardWidth, "--seat-color": `var(--app-seat-${seat})`} as CSSProperties}>
                    {seatName(seat)} · {v.scores[seat]}
                </span>)}
        </div>
        {/* the actions of the game, the most used one last, in the corner (CLAUDE.md §5) */}
        <TableActions status={status}>
            <button className="btn table-action" disabled={!v.canPass} onClick={() => store.pass()}>
                <FontAwesomeIcon icon={faForward}/>
                <span>{t("__name__Status.pass")}</span>
            </button>
            <button className="btn table-action" disabled={!v.canDraw} onClick={() => store.draw()}>
                <FontAwesomeIcon icon={faHandPointer}/>
                <span>{t("__name__Status.draw")}</span>
            </button>
        </TableActions>
        {v.hasGameEnded && <EndMessage onPlayAgain={() => onPlayAgain()} onMenu={() => onMenu()}>
            {v.winners.length === 1 && <Fireworks/>}
            <h2>{v.winners.length === 1 ? t("battleEnd.playerWon", {name: seatName(v.winners[0])}) : t("tie")}</h2>
            <p className="fs-5">{v.scores.map((score, seat) => `${seatName(seat)} ${t("__name__Status.points", {count: score})}`).join(" · ")}</p>
        </EndMessage>}
    </>;
};
