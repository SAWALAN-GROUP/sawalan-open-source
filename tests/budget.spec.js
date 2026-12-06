const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("records income and expenses and calculates the balance", async ({ page }) => {
  await page.getByLabel("Description").fill("Vente de fournitures");
  await page.getByLabel("Montant (GNF)").fill("100000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();
  await expect(page.locator("#income-total")).toContainText("100");
  await expect(page.locator("#balance")).toContainText("100");

  await page.getByLabel("Description").fill("Transport");
  await page.getByLabel("Montant (GNF)").fill("25000");
  await page.getByLabel("Type").selectOption("expense");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();
  await expect(page.locator("#expense-total")).toContainText("25");
  await expect(page.locator("#balance")).toContainText("75");
});

test("filters transactions and preserves them after reload", async ({ page }) => {
  await page.getByLabel("Description").fill("Recette test");
  await page.getByLabel("Montant (GNF)").fill("5000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  await page.getByLabel("Description").fill("Dépense test");
  await page.getByLabel("Montant (GNF)").fill("2000");
  await page.getByLabel("Type").selectOption("expense");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  await page.getByLabel("Afficher").selectOption("expense");
  await expect(page.getByText("Dépense test")).toBeVisible();
  await expect(page.getByText("Recette test")).toHaveCount(0);

  await page.reload();
  await expect(page.getByText("Recette test")).toBeVisible();
  await expect(page.getByText("Dépense test")).toBeVisible();
});

test("renders user-provided descriptions as text, not HTML", async ({ page }) => {
  const description = '<img src=x onerror="window.__xss=1">';
  await page.getByLabel("Description").fill(description);
  await page.getByLabel("Montant (GNF)").fill("1000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  await expect(page.locator("#transaction-list")).toContainText(description);
  await expect(page.locator("#transaction-list img")).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

test("exports a CSV file", async ({ page }) => {
  await page.getByLabel("Description").fill("Achat de cahiers");
  await page.getByLabel("Montant (GNF)").fill("3000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("sawalan-budget-export.csv");
});

test("removes a transaction and updates the balance", async ({ page }) => {
  await page.getByLabel("Description").fill("Test suppression");
  await page.getByLabel("Montant (GNF)").fill("7000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  await page.getByRole("button", { name: "Supprimer Test suppression" }).click();
  await expect(page.locator("#balance")).toContainText("0");
  await expect(page.getByText("Aucune opération pour le moment.")).toBeVisible();
});



test("imports valid CSV rows and preserves existing transactions", async ({ page }) => {
  await page.getByLabel("Description").fill("Opération déjà présente");
  await page.getByLabel("Montant (GNF)").fill("1000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  page.once("dialog", dialog => dialog.accept());
  const csv = String.fromCharCode(0xFEFF) +
    "Date;Description;Type;Montant (GNF)" + String.fromCharCode(13, 10) +
    "2026-12-01;Vente de cahiers;Recette;5000" + String.fromCharCode(13, 10) +
    "2026-12-02;Transport;Dépense;1200";
  await page.locator("#import-file").setInputFiles({
    name: "sauvegarde.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv, "utf8")
  });

  await expect(page.getByText("Vente de cahiers")).toBeVisible();
  await expect(page.getByText("Transport")).toBeVisible();
  await expect(page.getByText("Opération déjà présente")).toBeVisible();
  await expect(page.locator("#balance")).toContainText("4");
});

test("rejects invalid CSV without changing saved transactions", async ({ page }) => {
  await page.getByLabel("Description").fill("À conserver");
  await page.getByLabel("Montant (GNF)").fill("9000");
  await page.getByRole("button", { name: "Ajouter l'opération" }).click();

  const csv = "Date;Description;Type;Montant (GNF)" + String.fromCharCode(10) +
    "2026-99-99;Erreur;Recette;abc";
  await page.locator("#import-file").setInputFiles({
    name: "incorrect.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv, "utf8")
  });

  await expect(page.locator("#form-message")).toContainText("invalide");
  await expect(page.getByText("À conserver")).toBeVisible();
  await expect(page.locator("#balance")).toContainText("9");
});
