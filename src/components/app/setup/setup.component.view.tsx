import type {CSSProperties, KeyboardEvent, ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faPlay, faRobot} from "@fortawesome/free-solid-svg-icons";

import type {SetupStore} from "./setup.component.store.ts";
import {useStore} from "../../../state/store.ts";
import {AppBar} from "../../navigation/AppBar.tsx";
import {hasRules} from "../../navigation/rules.ts";
import {MAX_NAME_LENGTH, setupView} from "./setup.component.state.ts";
import type {OptionHint as OptionHintKey} from "../../../model/games.model.ts";

const SUIT_SYMBOLS = "♠♥♦♣";

// When a game in progress can be resumed, resuming it is the main action and starting a new game the second one
// what an option changes, under its value: a longer game, a harder one...
const OptionHint = ({hint}: { hint: OptionHintKey | null }) => {
    const {t} = useTranslation();
    return hint && <span className="choice-hint">{t(`optionHints.${hint}`)}</span>;
};

// on a phone, the keyboard's OK key goes to the next name, and closes the keyboard after the last one
const onNameEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const names = [...(event.currentTarget.closest(".setup-player-names")?.querySelectorAll<HTMLInputElement>(".seat-name") ?? [])];
    const next = names.at(names.indexOf(event.currentTarget) + 1);
    if (next) next.focus();
    else event.currentTarget.blur();
};

// onStart: a new game with these choices; barActions: what the game adds to the top bar, between the rules and the settings
export const Setup = ({store, onBack, onStart, onResume, barActions}: {
    store: SetupStore, onBack: () => void, onStart: () => void, onResume?: () => void, barActions?: ReactNode,
}) => {
    const v = setupView(useStore(store));
    const {t} = useTranslation();
    const suitCountLabel = (count: number, hint: OptionHintKey | null) =>
        [t("suitCountOption", {count}), hint && t(`optionHints.${hint}`)].filter(Boolean).join(", ");
    return (<div className="setup vstack position-relative">
            <AppBar title={t(`games.${v.gameId}`)} level={1} onBack={() => onBack()}
                    rulesOf={hasRules(v.gameId) ? v.gameId : undefined} actions={barActions}/>
            <div className="setup-body vstack align-items-center">
                <div className="setup-options d-flex flex-column text-center">
                    {/* a game for one player has nothing to choose about the players */}
                    {v.isSoloOrHumans && <div>
                        <span className="setup-label">{t("players")}</span>
                        <div className="choice-group setup-player-count mb-2">
                            {v.humanCountOptions.map(count => <button
                                key={count}
                                className="btn btn-choice text-nowrap"
                                aria-pressed={v.humanCount === count}
                                aria-label={count === 1 ? t("soloHint") : t("playerCount", {count})}
                                onClick={() => store.setPlayers(count)}>
                                {count === 1 ? <><FontAwesomeIcon icon={faRobot}/> {t("solo")}</> : count}
                            </button>)}
                        </div>
                        {/* alone against the computer, there is no name to type */}
                        {v.isSolo
                            ? <p className="choice-hint setup-solo-hint">{t("soloHint")}</p>
                            : <div className="setup-player-names">
                                {v.seats.map((_, index) => <div key={index} className="seat d-flex align-items-center gap-2"
                                                                style={{"--seat-color": `var(--app-seat-${index})`} as CSSProperties}>
                                    <i className="seat-dot" aria-hidden="true"/>
                                    <input className="form-control seat-name" type="text"
                                           value={v.playerNames[index]} maxLength={MAX_NAME_LENGTH}
                                           placeholder={t("playerNumber", {number: index + 1})}
                                           aria-label={t("playerName", {number: index + 1})}
                                           autoComplete="off"
                                           enterKeyHint={index < v.seats.length - 1 ? "next" : "done"}
                                           onKeyDown={onNameEnter}
                                           onChange={event => store.renamePlayer(index, event.target.value)}/>
                                </div>)}
                            </div>}
                    </div>}
                    {v.cardCountOptions.length > 0 && <div>
                        <span className="setup-label">{t("cardCount")}</span>
                        <div className="choice-group">
                            {v.cardCountOptions.map((option, index) => <button
                                    key={option}
                                    className="btn btn-choice px-3"
                                    disabled={!v.availableCardCounts[index]}
                                    aria-pressed={v.cardCount === option}
                                    onClick={() => store.setCardCount(option)}>
                                    {option}
                                    <OptionHint hint={v.cardCountHints[index]}/>
                                </button>
                            )}
                        </div>
                        {/* how the deck is shared between the players */}
                        {v.isSoloOrHumans && <p className="choice-hint setup-deal-hint">
                            {t("cardsEach", {count: v.cardsPerPlayer})}
                            {v.setAsideCount > 0 && ` · ${t("setAside", {count: v.setAsideCount})}`}
                        </p>}
                    </div>}
                    {v.suitCountOptions.length > 0 && <div>
                        <span className="setup-label">{t("suitCount")}</span>
                        <div className="choice-group">
                            {v.suitCountOptions.map((option, index) => <button
                                    key={option}
                                    className="btn btn-choice px-3"
                                    disabled={!v.availableSuitCounts[index]}
                                    aria-pressed={v.suitCount === option}
                                    aria-label={suitCountLabel(option, v.suitCountHints[index])}
                                    title={suitCountLabel(option, v.suitCountHints[index])}
                                    onClick={() => store.setSuitCount(option)}>
                                    {SUIT_SYMBOLS.slice(0, option)}
                                    <OptionHint hint={v.suitCountHints[index]}/>
                                </button>
                            )}
                        </div>
                    </div>}
                </div>
                <div className="setup-actions vstack">
                    {onResume
                        ? <>
                            <button onClick={onResume} className="btn btn-lg btn-primary text-nowrap">
                                <FontAwesomeIcon icon={faPlay}/> {t("resumeGame")}
                            </button>
                            <button onClick={() => onStart()} className="btn btn-lg btn-outline-primary">
                                {t("newGame")}
                            </button>
                        </>
                        : <button onClick={() => onStart()} className="btn btn-lg btn-primary">
                            {t("start")}
                        </button>}
                </div>
            </div>
        </div>
    );
};
