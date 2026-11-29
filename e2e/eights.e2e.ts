import {expect, type Page, test} from "@playwright/test";

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"];
// a game with known hands, on the 5 of hearts; the stock holds the other cards
const known = (hands: string[][], isSolo: boolean, playerNames: (string | null)[]) => {
    const used = new Set([...hands.flat(), "5H"]);
    const stock = ["S", "H", "D", "C"].flatMap(suit => RANKS.map(rank => rank + suit)).filter(card => !used.has(card));
    return {
        version: 1, isSolo, playerNames, moveCount: 4,
        game: {hands, stock, discard: ["5H"], suit: "H", turn: 0, drawn: null, winner: null, seed: 1, reshuffles: 0},
    };
};
const resume = async (page: Page, saved: object, players: string, key: string) => {
    await page.addInitScript(([game, storageKey]) => {
        localStorage.setItem("cardgames.settings", JSON.stringify({schemaVersion: 3, language: "fr"}));
        localStorage.setItem(storageKey, JSON.stringify(game));
    }, [saved, key] as const);
    await page.goto("/");
    await page.getByText("Huit américain").first().click();
    await page.getByRole("button", {name: players}).click();
    await page.getByRole("button", {name: "Reprendre la partie"}).click();
};

test("against the computer, an eight names the suit, the computer answers, and the first without cards wins", async ({page}) => {
    await resume(page, known([["8C", "KD"], ["2D", "QS", "3S"]], true, [null, null]), "Tu joues contre l'ordinateur.", "cardgames.eights.game.solo");
    await expect(page.getByRole("status")).toHaveText("À toi : pose une carte");

    await page.getByRole("button", {name: "Huit de trèfle"}).click();
    await page.getByRole("button", {name: "carreau", exact: true}).click();
    // the computer lays the 2 of diamonds
    await expect(page.getByRole("status")).toHaveText("À toi : pose une carte", {timeout: 3000});
    await expect(page.locator(".eights-seat")).toContainText("2 cartes");

    await page.getByRole("button", {name: "Roi de carreau"}).click();
    await expect(page.getByRole("heading", {name: "Tu as gagné !"})).toBeVisible();
});

test("between humans, each hand stays hidden until the device is passed and the next player shows it", async ({page}) => {
    await resume(page, known([["9H", "KC", "2S"], ["3D", "QS"]], false, ["Léa", "Tom"]), "2 joueurs", "cardgames.eights.game.2");
    await expect(page.getByRole("status")).toHaveText("Passe l'appareil à Joueur 1");
    await expect(page.getByRole("button", {name: "Neuf de cœur"})).toHaveCount(0);

    await page.getByRole("button", {name: "Voir mes cartes"}).click();
    await page.getByRole("button", {name: "Neuf de cœur"}).click();
    await expect(page.getByRole("status")).toHaveText("Passe l'appareil à Joueur 2");
    await page.getByRole("button", {name: "Voir mes cartes"}).click();
    await expect(page.getByRole("status")).toHaveText("Joueur 2 : aucune carte à poser, pioche");
});
