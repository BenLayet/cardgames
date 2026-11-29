import {useState} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faLock, faMedal} from "@fortawesome/free-solid-svg-icons";

import {Modal} from "@cardgames/table-kit/modal/Modal.tsx";
import {type Achievement, ACHIEVEMENTS} from "../../domain/spider-progress.model.ts";

// a short date, as for the records
const useDate = () => {
    const {i18n} = useTranslation();
    return (at: number) => new Date(at).toLocaleDateString(i18n.language, {day: "numeric", month: "short", year: "numeric"});
};

// The achievements of the Spider: each one with what it asks, and when it was unlocked
const AchievementsWindow = ({achievements, onClose}: { achievements: Partial<Record<Achievement, number>>, onClose: () => void }) => {
    const {t} = useTranslation();
    const date = useDate();
    const unlockedCount = ACHIEVEMENTS.filter(achievement => achievements[achievement] !== undefined).length;
    return <Modal title={t("achievements.title")} onClose={onClose}>
        <p className="achievements-count">{t("achievements.count", {unlocked: unlockedCount, total: ACHIEVEMENTS.length})}</p>
        <ul className="achievements-list">
            {ACHIEVEMENTS.map(achievement => {
                const at = achievements[achievement];
                return <li key={achievement} className={at === undefined ? "achievement--locked" : "achievement--unlocked"}>
                    <FontAwesomeIcon icon={at === undefined ? faLock : faMedal} className="achievement-icon"/>
                    <span className="achievement-name">{t(`achievements.names.${achievement}`)}</span>
                    <span className="achievement-description">{t(`achievements.descriptions.${achievement}`)}</span>
                    <span className="achievement-date">{at === undefined ? t("achievements.locked") : t("achievements.unlockedOn", {date: date(at)})}</span>
                </li>;
            })}
        </ul>
    </Modal>;
};

// The button of the top bar that opens the achievements
export const SpiderAchievements = ({achievements}: { achievements: Partial<Record<Achievement, number>> }) => {
    const {t} = useTranslation();
    const [isOpen, setOpen] = useState(false);
    return <>
        <button className="btn app-bar-button" title={t("achievements.title")} aria-label={t("achievements.title")}
                aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <FontAwesomeIcon icon={faMedal}/>
        </button>
        {isOpen && <AchievementsWindow achievements={achievements} onClose={() => setOpen(false)}/>}
    </>;
};
