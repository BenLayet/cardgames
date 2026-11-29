import type {CSSProperties, KeyboardEvent, ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faPlay, faRobot, faUser} from "@fortawesome/free-solid-svg-icons";

import type {SetupStore} from "./setup.component.store.ts";
import {selectors} from "./setup.component.selectors.ts";
import {useValues} from "../../../state/store.ts";
import {AppBar} from "../../navigation/AppBar.tsx";
import {hasRules} from "../../navigation/rules.ts";
import {MAX_NAME_LENGTH} from "./setup.component.state.ts";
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

// onStart: a new game; onBack: back to the home page;
// barActions: what the game adds to the top bar, between the rules and the settings;
// extraActions: other ways the game offers to start, under the main actions (Spider: the daily challenge)
export const Setup = ({store, onStart, onBack, onResume, barActions, extraActions}: {
    store: SetupStore, onStart: () => void, onBack: () => void, onResume?: () => void, barActions?: ReactNode, extraActions?: ReactNode,
}) => {
    const v = useValues(store, selectors);
    const {t} = useTranslation();
    const soloHint = v.hasComputer ? t("soloHint") : t("soloAloneHint");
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
                                aria-label={count === 1 ? soloHint : t("playerCount", {count})}
                                onClick={() => store.setPlayers(count)}>
                                {count === 1 ? <><FontAwesomeIcon icon={v.hasComputer ? faRobot : faUser}/> {t("solo")}</> : count}
                            </button>)}
                        </div>
                        {/* alone, or alone against the computer, there is no name to type */}
                        {v.isSingleHuman
                            ? <p className="choice-hint setup-solo-hint">{soloHint}</p>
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
                    {/* the number of players, then each seat as a human or the computer */}
                    {v.isMixedSeats && <div>
                        <span className="setup-label">{t("players")}</span>
                        <div className="choice-group setup-player-count mb-2">
                            {v.seatCountOptions.map(count => <button
                                key={count}
                                className="btn btn-choice text-nowrap"
                                aria-pressed={v.playerCount === count}
                                aria-label={t("playerCount", {count})}
                                onClick={() => store.setSeatCount(count)}>
                                {count}
                            </button>)}
                        </div>
                        <div className="setup-player-names">
                            {v.seats.map((seat, index) => {
                                const computerNumber = v.computerNumbers[index];
                                const kind = seat === "computer" ? t("computer") : t("human");
                                return <div key={index} className="seat d-flex align-items-center gap-2"
                                            style={{"--seat-color": `var(--app-seat-${index})`} as CSSProperties}>
                                    <i className="seat-dot" aria-hidden="true"/>
                                    {index === 0
                                        ? <span className="btn btn-choice seat-kind" aria-hidden="true"><FontAwesomeIcon icon={faUser}/></span>
                                        : <button type="button" className="btn btn-choice seat-kind" aria-pressed={seat === "computer"}
                                                  aria-label={t("seatKind", {number: index + 1, kind})} title={kind}
                                                  onClick={() => store.toggleSeat(index)}>
                                            <FontAwesomeIcon icon={seat === "computer" ? faRobot : faUser}/>
                                        </button>}
                                    {computerNumber !== null
                                        ? <span className="seat-computer">{v.computerCount > 1 ? t("computerNumber", {number: computerNumber}) : t("computer")}</span>
                                        : v.isSingleHuman
                                            ? <span className="seat-computer">{t("battleStatus.you")}</span>
                                            : <input className="form-control seat-name" type="text"
                                                     value={v.playerNames[index]} maxLength={MAX_NAME_LENGTH}
                                                     placeholder={t("playerNumber", {number: index + 1})}
                                                     aria-label={t("playerName", {number: index + 1})}
                                                     autoComplete="off"
                                                     enterKeyHint={v.seats.slice(index + 1).includes("human") ? "next" : "done"}
                                                     onKeyDown={onNameEnter}
                                                     onChange={event => store.renamePlayer(index, event.target.value)}/>}
                                </div>;
                            })}
                        </div>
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
                        {v.isSoloOrHumans && !v.isDeckShared && <p className="choice-hint setup-deal-hint">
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
                    {v.choiceGroups.map(({id, options, value}) => <div key={id}>
                        <span className="setup-label">{t(`choices.${id}.label`)}</span>
                        <div className="choice-group">
                            {options.map(option => <button
                                key={option}
                                className="btn btn-choice px-3 text-nowrap"
                                aria-pressed={value === option}
                                onClick={() => store.setChoice(id, option)}>
                                {t(`choices.${id}.values.${option}`)}
                            </button>)}
                        </div>
                    </div>)}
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
                    {extraActions}
                </div>
            </div>
        </div>
    );
};
