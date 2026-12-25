import { expect, test, type Page } from "@playwright/test";

/** 1x1-PNG; die Erkennung selbst wird in den Tests ersetzt. */
const photo = { name: "muenze.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") };

async function fill(page: Page) {
  for (const [label, value] of [["Land", "Deutschland"], ["Nennwert", "5"], ["Währung", "Deutsche Mark"], ["Prägejahr", "1970"], ["Münzzeichen", "G"], ["Material", "Silber"]] as const) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
}

test("manuell erfassen, ins Album einsortieren, Preis mit Quelle, Dublette", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Noch keine Münze erfasst")).toBeVisible();
  await page.getByRole("link", { name: "Münze mit Foto erfassen" }).click();
  await fill(page);
  await page.getByRole("button", { name: "Münze speichern" }).click();
  await expect(page.getByRole("heading", { name: "5 Deutsche Mark" })).toBeVisible();
  await expect(page.getByText("Karlsruhe, G")).toBeVisible();

  await page.getByLabel("Preis von (EUR)").fill("12,50");
  await page.getByLabel("Quelle").fill("Testauktion Los 1");
  await page.getByRole("button", { name: "Preis hinzufügen" }).click();
  await expect(page.getByText("Sammlerwert: 12,50")).toBeVisible();

  await page.getByRole("link", { name: "Zur Sammlung" }).click();
  await expect(page.getByRole("region", { name: "Bundesrepublik (D-Mark)" })).toBeVisible();

  await page.getByRole("link", { name: "Münze mit Foto erfassen" }).click();
  await fill(page);
  await page.getByRole("button", { name: "Münze speichern" }).click();
  await expect(page.getByText("Mögliche Dublette:")).toBeVisible();
  await expect(page.getByRole("button", { name: "Trotzdem speichern" })).toBeVisible();
});

test("unsichere Erkennung führt zu Rückfragen", async ({ page }) => {
  await page.route("**/api/recognize", (route) => route.fulfill({ json: {
    isCoin: true, grade: "ss", conditionNotes: "Leicht berieben.",
    attributes: { country: "Deutschland", denomination: "5", currency: "Deutsche Mark", year: null, mintMark: "", mint: "", material: "Silber", edge: "", notes: "", fineness: null, weightG: null, diameterMm: null },
    uncertain: ["material"],
    issues: [{ field: "year", severity: "rueckfrage", message: "Welche Jahreszahl steht auf der Münze?" }],
  } }));
  await page.goto("/erfassen");
  await page.getByLabel("Foto Vorderseite").setInputFiles(photo);
  await page.getByRole("button", { name: "Foto auswerten" }).click();
  await expect(page.getByText("Welche Jahreszahl steht auf der Münze?")).toBeVisible();
  await expect(page.getByLabel("Prägejahr")).toHaveValue("");
});

test("ohne Zugangscode bleibt die Erkennung gesperrt, die Eingabe geht weiter", async ({ page }) => {
  await page.goto("/erfassen");
  await page.getByLabel("Foto Vorderseite").setInputFiles(photo);
  await page.getByRole("button", { name: "Foto auswerten" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Zugangscode" })).toBeVisible();
  await expect(page.getByLabel("Land", { exact: true })).toBeEditable();
});

test("API lehnt falschen Code ab", async ({ request }) => {
  for (const path of ["/api/recognize", "/api/notion", "/api/sheets"]) {
    expect((await request.post(path, { data: {}, headers: { "x-app-code": "falsch" } })).status()).toBe(401);
  }
  expect((await request.get("/api/market?q=x")).status()).toBe(401);
});

test("Bearbeiten behält Preise, Album folgt der Korrektur, Eingaben bleiben", async ({ page }) => {
  await page.goto("/erfassen");
  await fill(page);
  await page.getByLabel("Prägejahr").fill("");
  await page.getByRole("button", { name: "Münze speichern" }).click();
  await page.getByRole("button", { name: "Trotzdem speichern" }).click();
  await page.getByRole("button", { name: "Angaben bearbeiten" }).click();
  await page.getByLabel("Prägejahr").fill("1970");
  await page.getByLabel("Preis von (EUR)").fill("1.250");
  await page.getByLabel("Quelle").fill("Testauktion Los 2");
  await page.getByRole("button", { name: "Preis hinzufügen" }).click();
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await expect(page.getByText("Sammlerwert: 1.250,00")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: "Bundesrepublik" })).toHaveCount(2);
});

test("Kaufpreis und Anzahl erscheinen in der Übersicht", async ({ page }) => {
  await page.goto("/erfassen");
  await fill(page);
  await page.getByLabel("Anzahl").fill("2");
  await page.getByLabel("Kaufpreis je Stück (EUR)").fill("8");
  await page.getByRole("button", { name: "Münze speichern" }).click();
  await page.getByLabel("Preis von (EUR)").fill("10");
  await page.getByLabel("Quelle").fill("Testhändler");
  await page.getByRole("button", { name: "Preis hinzufügen" }).click();
  await expect(page.getByText("Sammlerwert: 10,00")).toBeVisible();
  await page.getByRole("link", { name: "Zur Sammlung" }).click();
  const overview = page.getByRole("region", { name: "Übersicht" });
  await expect(overview).toContainText("20,00");
  await expect(overview).toContainText("2 Münzen. Bezahlt: 16,00");
});

test("Sammlungsdatei importieren, zweiter Import überschreibt nichts", async ({ page }) => {
  const coin = {
    id: "imp-1", createdAt: "2026-12-25T00:00:00.000Z", country: "Deutschland", denomination: "10", currency: "Pfennig", year: 1912,
    mintMark: "G", mint: "Karlsruhe", material: "Kupfer-Nickel", fineness: null, weightG: null, diameterMm: null, edge: "", notes: "",
    uncertain: [], grade: null, proof: false, conditionNotes: "", catalogRef: "", catalogUrl: null, album: "",
    status: "bestätigt", imageHash: null, values: [], photos: { front: null, back: null },
  };
  const file = { name: "s.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ coins: [coin] })) };
  await page.goto("/");
  await page.getByLabel("Sammlungsdatei importieren").setInputFiles(file);
  await expect(page.getByRole("status")).toContainText("1 Münzen importiert");
  await expect(page.getByRole("region", { name: "Deutsches Kaiserreich" })).toBeVisible();
  await page.getByLabel("Sammlungsdatei importieren").setInputFiles(file);
  await expect(page.getByRole("status")).toContainText("1 waren schon vorhanden");
});

test("automatische Bewertung: Preise, Schätzung in Klammern und Auflage", async ({ page }) => {
  await page.route("**/api/status", (route) => route.fulfill({ json: { accessCode: true, recognition: true, research: true, catalog: false, notion: false, sheets: false } }));
  await page.route("**/api/research", (route) => route.fulfill({ json: { mintage: 50000, values: [{ id: "ki-1", kind: "Händlerpreis", fromEur: 4, toEur: 6, grade: null, source: "ma-shops.de (KI-Recherche, ungeprüft)", url: "https://example.org/a", date: "2026-12-25" }] } }));
  await page.goto("/");
  const file = { coins: [{ id: "auto-1", createdAt: "2026-12-25", country: "Deutschland", denomination: "10", currency: "Pfennig", year: 1912, mintMark: "G", mint: "", material: "Kupfer-Nickel", fineness: null, weightG: null, diameterMm: null, edge: "", notes: "", uncertain: [], grade: "ss", proof: false, conditionNotes: "", catalogRef: "", catalogUrl: null, album: "", status: "manuell", imageHash: null, values: [], photos: { front: null, back: null } }] };
  await page.getByLabel("Sammlungsdatei importieren").setInputFiles({ name: "s.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  await page.getByRole("link", { name: /10 Pfennig/ }).click();
  await expect(page.getByText(/\(Schätzung: 5,00\s€\)/)).toBeVisible();
  await expect(page.getByText(/Auflage: 50\.000 \(selten\)/)).toBeVisible();
  await page.screenshot({ path: "/tmp/bewertung.png", fullPage: true });
});
