import {useTranslation} from "react-i18next";
import {useEffect, useState} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faGear, faMusic, faVolumeHigh, faVolumeLow, faVolumeXmark, faXmark, type IconDefinition} from "@fortawesome/free-solid-svg-icons";

import {LANGUAGES, type Language} from "../../../services/language.service.ts";
import {useStore} from "../../../state/store.ts";
import type {SettingsStore} from "./settings.component.store.ts";

// written in their own language, so they can be recognized whatever the current language
const LANGUAGE_LABELS: Record<Language, { flag: string, name: string, switchTo: string }> = {
    en: {flag: "🇬🇧", name: "English", switchTo: "Switch to English"},
    fr: {flag: "🇫🇷", name: "Français", switchTo: "Changer la langue en français"},
};

// far left is off, and shows it: crossed out speaker, greyed slider, "off" written instead of the percentage
const VolumeRow = ({label, offLabel, icon, volume, onChange}: {
    label: string, offLabel: string, icon: IconDefinition, volume: number, onChange: (volume: number) => void,
}) => {
    const isOff = volume <= 0;
    return (
        <div className={`settings-menu-row settings-volume${isOff ? " settings-volume--off" : ""}`}>
            <span>{label}</span>
            <span className="settings-volume-control">
                <FontAwesomeIcon className="settings-volume-icon" icon={isOff ? faVolumeXmark : icon}/>
                <input
                    type="range" min={0} max={100} step={5}
                    value={volume}
                    aria-label={label}
                    aria-valuetext={isOff ? offLabel : `${volume} %`}
                    onChange={e => onChange(Number(e.target.value))}/>
                <span className="settings-volume-value">{isOff ? offLabel : `${volume} %`}</span>
            </span>
        </div>
    );
};

export const Settings = ({store}: { store: SettingsStore }) => {
    const v = useStore(store);
    // only a menu over the screen, nothing else depends on it
    const [isMenuOpen, setMenuOpen] = useState(false);
    const toggleMenu = () => setMenuOpen(open => !open);
    const {t} = useTranslation();
    // the Escape key closes the menu, like the other windows over the screen
    useEffect(() => {
        if (!isMenuOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMenuOpen(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isMenuOpen]);
    return (
        <div className="settings-menu">
            <button
                className="btn btn-outline-primary"
                title={t("settings")}
                aria-label={t("settings")}
                aria-expanded={isMenuOpen}
                onClick={() => toggleMenu()}>
                <FontAwesomeIcon icon={isMenuOpen ? faXmark : faGear}/>
            </button>
            {isMenuOpen && <>
                <div className="settings-menu-backdrop" onClick={() => toggleMenu()}/>
                <div className="settings-menu-panel" role="dialog" aria-label={t("settings")}>
                    <div className="settings-menu-row">
                        <span>{t("language")}</span>
                        <span className="d-inline-flex gap-2">
                            {LANGUAGES.map(language => <button
                                key={language}
                                onClick={() => store.setLanguage(language)}
                                className={`btn ${v.language === language ? 'btn-primary' : 'btn-outline-primary'}`}
                                title={LANGUAGE_LABELS[language].name}
                                aria-label={LANGUAGE_LABELS[language].switchTo}>
                                {LANGUAGE_LABELS[language].flag}
                            </button>)}
                        </span>
                    </div>
                    <VolumeRow
                        label={t("music")} offLabel={t("musicOff")} icon={faMusic}
                        volume={v.musicVolume}
                        onChange={volume => store.setMusicVolume(volume)}/>
                    <VolumeRow
                        label={t("sounds")} offLabel={t("soundsOff")} icon={v.soundsVolume < 50 ? faVolumeLow : faVolumeHigh}
                        volume={v.soundsVolume}
                        onChange={volume => store.setSoundsVolume(volume)}/>
                    {/* the clock of Spider keeps counting for the records when it is hidden */}
                    <label className="settings-menu-row settings-switch">
                        <span>{t("showClock")}</span>
                        <input type="checkbox" role="switch" checked={v.showClock}
                               onChange={e => store.setShowClock(e.target.checked)}/>
                    </label>
                </div>
            </>}
        </div>
    );
};
