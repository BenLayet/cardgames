import {expect, test} from "@playwright/test";

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"];
// the player holds the 7 of spades, the computer the 7 of clubs and the jack of spades; the other cards are laid down
const hands = [["7S"], ["7C", "JS"]];
const held = new Set(hands.flat());
const laid = ["S", "H", "D", "C"].flatMap(suit => RANKS.map(rank => rank + suit)).filter(card => card !== "JC" && !held.has(card));
const saved = {
    version: 1, isSolo: true, playerNames: [null, null], moveCount: 6,
    game: {hands, pairs: [laid, []], turn: 0, lastDraw: null, loser: null, seed: 1, draws: 6},
};

test("drawing the pair of the last card wins: the computer keeps the jack of spades", async ({page}) => {
    await page.addInitScript(game => {
        localStorage.setItem("cardgames.settings", JSON.stringify({schemaVersion: 3, language: "fr"}));
        localStorage.setItem("cardgames.pouilleux.game.solo", JSON.stringify(game));
    }, saved);
    await page.goto("/");
    await page.getByText("Pouilleux").first().click();
    await page.getByRole("button", {name: "Tu joues contre l'ordinateur."}).click();
    await page.getByRole("button", {name: "Reprendre la partie"}).click();
    await expect(page.getByRole("status")).toHaveText("À toi : pioche une carte dans la main de l'ordinateur");

    // the jack of spades lies second: the first card is the 7 of clubs
    await page.getByRole("button", {name: "Piocher la carte 1 de Ordinateur"}).click();
    await expect(page.getByRole("heading", {name: "Tu as gagné !"})).toBeVisible();
    await expect(page.getByText("L'ordinateur garde le valet de pique.")).toBeVisible();
});
