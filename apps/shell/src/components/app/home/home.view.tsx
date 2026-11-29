import {useTranslation} from "react-i18next";

import type {Card} from "@cardgames/game-api/deck.model.ts";
import type {GameDefinition, GameId} from "@cardgames/game-api/games.model.ts";
import {GAMES} from "../../../games.ts";
import {CardView} from "@cardgames/cards/CardView.tsx";
import {AppBar} from "@cardgames/table-kit/navigation/AppBar.tsx";
import {AboutButton} from "../../navigation/AboutButton.tsx";

// a few cards fanned out on each tile, null for a card seen from the back; two backs for a game not given its cards yet
const DEFAULT_FAN = [null, null];
const FANS: Partial<Record<GameId, (Card | null)[]>> = {
    bataille: ["KH", "AS"],
    memory: ["7S", "7C"],
    huitAmericain: ["8S", "8H"],
    batailleCorse: ["JD", "QC"],
    spider: [null, null, "QS"],
    crapette: ["9H", "8C"],
    pouilleux: ["JS", "JC"],
};

// a game against the computer, or that one player can play alone, is played alone or with others
const PlayerCount = ({game}: { game: GameDefinition }) => {
    const {t} = useTranslation();
    if (game.computerOpponents || (game.soloOrHumans && game.minPlayers === 1)) return game.maxPlayers === 2 ? t("aloneOrTwo") : t("aloneOrUpTo", {count: game.maxPlayers});
    return game.minPlayers === game.maxPlayers
        ? t("playerCount", {count: game.minPlayers})
        : t("playerRange", {min: game.minPlayers, max: game.maxPlayers});
};

const Fan = ({cards}: { cards: (Card | null)[] }) => <div className="game-tile-fan" aria-hidden="true">
    {cards.map((card, i) => {
        const angle = (i - (cards.length - 1) / 2) * 12;
        return <div key={i} className="game-tile-fan-card" style={{transform: `translateX(-50%) translateX(${angle * 0.9}px) rotate(${angle}deg)`}}>
            <CardView card={card ?? "AS"} faceUp={card !== null}/>
        </div>;
    })}
</div>;

// The list of the games that can be played
export const Home = ({onGameSelected}: { onGameSelected: (gameId: GameId) => void }) => {
    const {t} = useTranslation();
    return (<main className="home vstack align-items-center">
            <AppBar title={t("title")} level={0} info={<AboutButton/>}/>
            <span className="eyebrow">{t("tagline")}</span>
            <div className="game-tiles">
                {GAMES.filter(game => game.available).map(game => <button
                    key={game.id}
                    className="game-tile"
                    onClick={() => onGameSelected(game.id)}>
                    <Fan cards={FANS[game.id] ?? DEFAULT_FAN}/>
                    <span className="game-tile-name display-font">{t(`games.${game.id}`)}</span>
                    <span className="game-tile-players"><PlayerCount game={game}/></span>
                    <span className="game-tile-description">{t(`gameDescriptions.${game.id}`)}</span>
                </button>)}
            </div>
        </main>
    );
};
