import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faRoute} from "@fortawesome/free-solid-svg-icons";

import {Modal} from "@cardgames/table-kit/modal/Modal.tsx";

// Asks the player to confirm giving up: the solution is shown from the deal, and the game is lost
export const SpiderSolutionConfirm = ({onConfirm, onClose}: { onConfirm: () => void, onClose: () => void }) => {
    const {t} = useTranslation();
    return <Modal title={t("solution.title")} placement="sheet" onClose={onClose}>
        <p>{t("solution.explanation")}</p>
        <p><strong>{t("solution.warning")}</strong></p>
        <div className="spider-solution-actions">
            <button className="btn btn-primary" onClick={onConfirm}>
                <FontAwesomeIcon icon={faRoute}/> {t("solution.confirm")}
            </button>
            <button className="btn btn-outline-primary" onClick={onClose}>{t("solution.cancel")}</button>
        </div>
    </Modal>;
};
