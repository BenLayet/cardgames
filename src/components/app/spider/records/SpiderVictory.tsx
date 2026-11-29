import {useState} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCalendarDay, faCrown, faFire, faMedal, faShareNodes, faStopwatch, faTrophy} from "@fortawesome/free-solid-svg-icons";

import {formatDuration, type RecordPeriod, type SpiderWin} from "../../../../model/spider-records.model.ts";
import type {Achievement} from "../../../../model/spider-progress.model.ts";

type Rank = { rank: number, period: RecordPeriod } | null;
const isRecord = (rank: Rank) => rank?.rank === 1 && rank.period === "all";

// the day of a daily challenge, as "29 nov. 2026"
const useDayLabel = () => {
    const {i18n} = useTranslation();
    return (day: string) => {
        const [year, month, date] = day.split("-").map(Number);
        return new Date(year, month - 1, date).toLocaleDateString(i18n.language, {day: "numeric", month: "short", year: "numeric"});
    };
};

// The result of a daily challenge, to send to other players: shared by the device, or copied
const ShareButton = ({text}: { text: string }) => {
    const {t} = useTranslation();
    const [isCopied, setCopied] = useState(false);
    const share = async () => {
        try {
            if (typeof navigator.share === "function") await navigator.share({text});
            else {
                await navigator.clipboard.writeText(text);
                setCopied(true);
            }
        } catch {
            // the player closed the share sheet, or the clipboard cannot be written
        }
    };
    return <button className="btn btn-outline-primary btn-sm victory-share" onClick={() => void share()}>
        <FontAwesomeIcon icon={faShareNodes}/> {isCopied ? t("daily.copied") : t("daily.share")}
    </button>;
};

// What the victory says about the won game: its kind, its moves and time, and its place among the best games
// of its kind, over the most important period where it has one; the days won in a row, the achievements unlocked,
// and for a daily challenge its day and the best score of it
export const SpiderVictory = ({win, moveRank, timeRank, bestMoves, bestTime, dailyBest, streak, bestStreak, unlocked}: {
    win: SpiderWin, moveRank: Rank, timeRank: Rank, bestMoves: SpiderWin | null, bestTime: SpiderWin | null,
    dailyBest: SpiderWin | null, streak: number, bestStreak: number, unlocked: Achievement[],
}) => {
    const {t} = useTranslation();
    const dayLabel = useDayLabel();
    const moves = (win: SpiderWin) => t("moves", {count: win.moveCount});
    const time = (win: SpiderWin | null) => win?.elapsedMs == null ? null : formatDuration(win.elapsedMs);
    // a new record of all time, of moves, of time, or of both
    const newRecord = isRecord(moveRank) && isRecord(timeRank) ? "newRecord"
        : isRecord(moveRank) ? "newMoveRecord" : isRecord(timeRank) ? "newTimeRecord" : null;
    const best = [bestMoves && moves(bestMoves), time(bestTime)].filter(Boolean).join(" · ");
    const rankLine = (key: "moveRank" | "timeRank", rank: Rank) => rank && !isRecord(rank) &&
        <p className="victory-rank">
            <FontAwesomeIcon icon={key === "moveRank" ? faTrophy : faStopwatch}/>
            {" "}{t(`records.${key}`, {rank: rank.rank, period: t(`records.of.${rank.period}`)})}
        </p>;
    const kind = t("records.kind", {cards: t("records.cardCount", {count: win.cardCount}), suits: t("suitCountOption", {count: win.suitCount})});
    const result = [moves(win), time(win)].filter(Boolean).join(" · ");
    return <>
        {win.daily !== undefined && <p className="victory-daily">
            <FontAwesomeIcon icon={faCalendarDay}/> {t("daily.title", {date: dayLabel(win.daily)})}
        </p>}
        <p className="victory-kind">{kind}</p>
        <p className="fs-4">{result}</p>
        {newRecord && <p className="victory-record"><FontAwesomeIcon icon={faCrown}/> {t(`records.${newRecord}`)}</p>}
        {rankLine("moveRank", moveRank)}
        {rankLine("timeRank", timeRank)}
        {moveRank === null && timeRank === null && best && <p className="victory-best">{t("records.best", {best})}</p>}
        {dailyBest !== null && dailyBest.wonAt !== win.wonAt && <p className="victory-best">{t("daily.best", {best: moves(dailyBest)})}</p>}
        {win.daily !== undefined && <ShareButton text={t("daily.shareText", {date: dayLabel(win.daily), kind, result})}/>}
        {streak > 0 && <p className="victory-streak">
            <FontAwesomeIcon icon={faFire}/> {t("streak.current", {count: streak})}
        </p>}
        {streak > 0 && bestStreak > streak && <p className="victory-best">{t("streak.best", {count: bestStreak})}</p>}
        {unlocked.length > 0 && <>
            <p className="victory-streak"><FontAwesomeIcon icon={faMedal}/> {t("achievements.unlocked", {count: unlocked.length})}</p>
            <ul className="victory-unlocked">
                {unlocked.map(achievement => <li key={achievement}>{t(`achievements.names.${achievement}`)}</li>)}
            </ul>
        </>}
    </>;
};
