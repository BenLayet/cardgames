import {type CSSProperties, type MouseEvent, useMemo, useRef} from "react";
import {useTranslation} from "react-i18next";

import type {MemoryGameStore} from "./game.component.store.ts";
import {selectors} from "./game.component.selectors.ts";
import {useValues} from "@cardgames/table-kit/state/store.ts";
import {useMeasure} from "@cardgames/table-kit/hooks/useMeasure.ts";
import {AnimatedCardView, type LayoutState} from "@cardgames/cards/AnimatedCardView.tsx";
import {isCompactWidth} from "@cardgames/cards/card-size.ts";
import {useCardName} from "@cardgames/cards/useCardName.ts";
import {Fireworks} from "@cardgames/table-kit/fireworks/Fireworks.tsx";
import {EndMessage} from "@cardgames/table-kit/end-message/EndMessage.tsx";
import {TableActions} from "@cardgames/table-kit/navigation/TableActions.tsx";
import {gridLayout} from "./game.component.layout.ts";

// the cards are dealt one after the other, row by row
const DEAL_STAGGER_MS = 30;

type GameProps = { store: MemoryGameStore, onPlayAgain: () => void, onMenu: () => void };

export const Game = (props: GameProps) => {
    const v = useValues(props.store, selectors);
    // the grid is laid out again for another number of cards
    return v.isDealt ? <Table key={v.pairCount} {...props}/> : null;
};

const Table = ({store, onPlayAgain, onMenu}: GameProps) => {
    const v = useValues(store, selectors);
    const {t} = useTranslation();
    const cardName = useCardName();
    const tableRef = useRef<HTMLDivElement>(null);
    const size = useMeasure(() => {
        const rect = tableRef.current?.getBoundingClientRect();
        return rect ? {width: rect.width, height: rect.height} : null;
    }, [tableRef]);
    const placeCount = v.cardsWithLocation.length;
    const layout = useMemo(() => size && size.width > 0 ? gridLayout(placeCount, size.width, size.height) : null, [size, placeCount]);
    // the cards are drawn from the top left corner of the table: each place is where the grid puts it
    const layoutState: LayoutState | null = useMemo(() => {
        if (!layout) return null;
        const stackLocations: LayoutState["stackLocations"] = {};
        layout.places.forEach(({x, y}, index) => {
            stackLocations[`place${index}`] = {left: x - layout.cardWidth / 2, top: y - layout.cardHeight / 2};
        });
        return {table: {left: 0, top: 0}, stackLocations};
    }, [layout]);

    const seatName = (seat: number) => v.playerNames[seat] ?? t("playerNumber", {number: seat + 1});
    // a tap beside the cards also turns back two cards that do not match
    const onTableClicked = (event: MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget && v.isWaitingToHide) store.placeClicked(0);
    };

    const status = () => {
        if (v.hasGameEnded) return null;
        // two cards that do not match: what to do, alone on the line so that it stays short
        if (v.isWaitingToHide) return t("memoryStatus.noPair");
        const what = (() => {
            if (v.isSolo) {
                if (!v.hasPlayed) return t("memoryStatus.start");
                return v.lastMoveFoundPair && v.flippedCount === 0 ? t("memoryStatus.pairFound") : null;
            }
            if (v.lastMoveFoundPair && v.flippedCount === 0) return t("memoryStatus.pairFoundBy", {name: seatName(v.turn)});
            return t("memoryStatus.turnOf", {name: seatName(v.turn)});
        })();
        const score = v.isSolo
            ? t("memoryStatus.attempts", {count: v.attempts[0] ?? 0, found: v.foundPairCount, total: v.pairCount})
            : v.pairs.map((count, seat) => `${seatName(seat)} ${count}`).join(" · ");
        return [what, score].filter(Boolean).join(" · ");
    };

    // the players from the most pairs to the fewest, each with their place
    const ranking = v.pairs.map((count, seat) => ({seat, count, place: 1 + v.pairs.filter(other => other > count).length}))
        .sort((a, b) => a.place - b.place || a.seat - b.seat);
    const place = (rank: number) => t("place", {count: rank, ordinal: true});

    return <>
        <div ref={tableRef} className="memory-table" onClick={onTableClicked}
             style={layout ? {"--memory-card-w": `${layout.cardWidth}px`} as CSSProperties : undefined}>
            <div className="memory-cards">
                {layoutState && v.cardsWithLocation.map((c, index) =>
                    <AnimatedCardView key={c.card} card={c.card} placement={c.placement} layoutState={layoutState}
                                      entry={v.isRestored ? "inPlace" : index * DEAL_STAGGER_MS}
                                      compact={layout !== null && isCompactWidth(layout.cardWidth)}
                                      dimmed={v.owners[index] !== null}/>)}
                {/* a place to tap over each card, and the colour of the player who found it */}
                {layout?.places.map(({x, y}, index) => {
                    const owner = v.owners[index];
                    const {faceUp} = v.cardsWithLocation[index].placement;
                    const move = v.clickMoves[index];
                    return <button key={index} type="button" className="memory-place"
                                   style={{left: x, top: y, ...(owner !== null ? {"--seat-color": `var(--app-seat-${owner})`} : {})} as CSSProperties}
                                   aria-label={faceUp ? cardName(v.cardsWithLocation[index].card) : t("memoryStatus.hiddenCard", {number: index + 1})}
                                   aria-disabled={move === null}
                                   onClick={() => store.placeClicked(index)}>
                        {owner !== null && !v.isSolo && <i className="memory-owner" aria-hidden="true"/>}
                    </button>;
                })}
            </div>
        </div>
        <TableActions status={status()}/>
        {v.hasGameEnded && <EndMessage onPlayAgain={() => onPlayAgain()} onMenu={() => onMenu()}
                                       onReplay={() => store.replay()}>
            {v.winners.length === 1 && <Fireworks/>}
            {v.isSolo && <>
                <h2>{t("memoryEnd.solo")}</h2>
                <p className="fs-5">{t("memoryEnd.attempts", {count: v.attempts[0] ?? 0, pairs: v.pairCount})}</p>
            </>}
            {!v.isSolo && <>
                <h2>{v.winners.length === 1 ? t("battleEnd.playerWon", {name: seatName(v.winners[0])}) : t("tie")}</h2>
                <ol className="battle-ranking">
                    {ranking.map(({seat, count, place: rank}) =>
                        <li key={seat} className={rank === 1 ? "battle-ranking-first" : undefined}
                            style={{"--seat-color": `var(--app-seat-${seat})`} as CSSProperties}>
                            <span className="battle-ranking-place">{place(rank)}</span>
                            <i className="seat-dot" aria-hidden="true"/>
                            <span className="battle-ranking-name">{seatName(seat)}</span>
                            <span className="battle-ranking-why">{t("memoryEnd.pairs", {count})}</span>
                        </li>)}
                </ol>
            </>}
        </EndMessage>}
    </>;
};
