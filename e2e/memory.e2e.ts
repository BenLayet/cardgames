import {expect, test} from "@playwright/test";

// 8 cards of 16 left face down: the 7 and the 8 of each colour; the other places were found by Ben (seat 0) and Léa (seat 1)
const cards = ["AS", "AC", "AH", "AD", "KS", "KC", "KH", "KD", "QS", "QC", "QH", "QD", "7S", "8H", "7C", "8D"];
const owners = [0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, null, null, null, null];
const saved = {
    version: 1, seed: 3, isSolo: false, playerNames: [null, null], moveCount: 20,
    game: {cards, owners, flipped: [], seen: cards.map(() => true), turn: 1, pairs: [3, 3], attempts: [5, 5]},
};

test("players take turns turning two cards over, and the one with the most pairs wins", async ({page}) => {
    await page.addInitScript(game => {
        localStorage.setItem("cardgames.settings", JSON.stringify({schemaVersion: 3, language: "fr", cardCounts: {memory: 16}}));
        localStorage.setItem("cardgames.memory.game.2.16", JSON.stringify(game));
    }, saved);
    await page.goto("/");
    await page.getByText("Memory").first().click();
    await page.getByRole("button", {name: "2 joueurs"}).click();
    await page.getByRole("textbox").nth(0).fill("Ben");
    await page.getByRole("textbox").nth(1).fill("Léa");
    await page.getByRole("button", {name: "Reprendre la partie"}).click();
    await expect(page.getByRole("status")).toHaveText("À Léa de jouer · Ben 3 · Léa 3");

    const place = (index: number) => page.locator(".memory-place").nth(index);
    // the 7 of spades and the 8 of hearts do not match: they are turned back by a tap, and Ben plays
    await place(12).click();
    await place(13).click();
    await expect(page.getByRole("status")).toHaveText("Pas de paire : touche pour les retourner");
    await place(0).click();
    await expect(page.getByRole("status")).toHaveText("À Ben de jouer · Ben 3 · Léa 3");

    // Ben finds both pairs left, playing again after the first
    await place(12).click();
    await place(14).click();
    await expect(page.getByRole("status")).toHaveText("Paire pour Ben, qui rejoue · Ben 4 · Léa 3");
    await place(13).click();
    await place(15).click();

    await expect(page.getByRole("heading", {name: "Ben a gagné !"})).toBeVisible();
    await expect(page.locator(".battle-ranking li")).toHaveText([/1er.*Ben.*5 paires/, /2e.*Léa.*3 paires/]);
});
