import {expect, test} from "@playwright/test";

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"];
// the player holds the 7 of spades, the computer the 7 of clubs and the jack of spades; the other cards are laid down
const hands = [["7S"], ["7C", "JS"]];
const held = new Set(hands.flat());
const laid = ["S", "H", "D", "C"].flatMap(suit => RANKS.map(rank => rank + suit)).filter(card => card !== "JC" && !held.has(card));
const saved = {
    version: 2, seats: ["human", "computer"], playerNames: [null, null], moveCount: 6,
    game: {hands, pairs: [laid, []], turn: 0, hasDrawn: false, lastDraw: null, loser: null, seed: 1, draws: 6},
};

test("the player picks a card in the fan, lays the pair down and wins: the computer keeps the jack of spades", async ({page}) => {
    await page.addInitScript(game => {
        localStorage.setItem("cardgames.settings", JSON.stringify({schemaVersion: 3, language: "fr", seats: {pouilleux: ["human", "computer"]}}));
        localStorage.setItem("cardgames.pouilleux.game.hc", JSON.stringify(game));
    }, saved);
    await page.goto("/");
    await page.getByText("Pouilleux").first().click();
    await page.getByRole("button", {name: "Reprendre la partie"}).click();
    await expect(page.getByRole("status")).toHaveText("À toi : choisis une carte chez Ordinateur");

    // the jack of spades lies second: the first card is the 7 of clubs
    // on the part of the card that shows, on the left of the second one
    await page.getByRole("button", {name: "Piocher la carte 1 de Ordinateur"}).click({position: {x: 10, y: 60}});
    await expect(page.getByRole("status")).toContainText("Tu as pioché : Sept de trèfle");
    await page.getByRole("button", {name: "Sept de pique"}).click();
    await expect(page.getByRole("status")).toHaveText("Touche la carte qui fait la paire");
    await page.getByRole("button", {name: "Sept de trèfle"}).click();
    await expect(page.getByRole("heading", {name: "Tu as gagné !"})).toBeVisible();
    await expect(page.getByText("Ordinateur garde le valet de pique.")).toBeVisible();
});
