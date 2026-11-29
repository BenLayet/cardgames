import {useState} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCircleInfo} from "@fortawesome/free-solid-svg-icons";

import {About} from "./About.tsx";

// The info button of the home page bar, which opens the About window
export const AboutButton = () => {
    const {t} = useTranslation();
    // only a window over the screen, nothing else depends on it
    const [isAboutOpen, setAboutOpen] = useState(false);
    return <>
        <button className="btn app-bar-button" title={t("about.button")} aria-label={t("about.button")}
                onClick={() => setAboutOpen(true)}>
            <FontAwesomeIcon icon={faCircleInfo}/>
        </button>
        {isAboutOpen && <About onClose={() => setAboutOpen(false)}/>}
    </>;
};
