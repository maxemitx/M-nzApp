import { expect, test } from "@playwright/test";
import { suggestAlbum } from "../../lib/domain/albums";
import { duplicateKey, findDuplicates, hammingDistance } from "../../lib/domain/duplicates";
import { epochCandidates } from "../../lib/domain/epochs";
import { toCsv } from "../../lib/domain/export";
import { mintFor } from "../../lib/domain/germany";
import { meltValueEur, metalOf } from "../../lib/domain/melt";
import { summarize } from "../../lib/domain/summary";
import { parsePrice } from "../../lib/domain/number";
import { emptyAttributes, type Coin } from "../../lib/domain/types";
import { validate } from "../../lib/domain/validate";

const fiveMark = { ...emptyAttributes, country: "Deutschland", denomination: "5", currency: "Deutsche Mark", year: 1970, mintMark: "G", material: "Silber" };
const coin = (patch: Partial<Coin>): Coin => ({ ...fiveMark, uncertain: [], quantity: 1, purchaseEur: null, id: "a", createdAt: "", grade: null, proof: false, conditionNotes: "", catalogRef: "", catalogUrl: null, album: "x", status: "manuell", imageHash: null, values: [], mintage: null, checkedAt: null, history: [], ...patch });
const keys = (country: string, currency: string, year: number) => epochCandidates(country, currency, year).map((e) => e.key);

test("Epochen: eindeutig, mehrdeutig und unbekannt", () => {
  expect(keys("Deutschland", "Mark", 1913)).toEqual(["kaiserreich"]);
  expect(keys("Deutschland", "Deutsche Mark", 1970)).toEqual(["brd-dm"]);
  expect(keys("DDR", "Mark", 1970)).toEqual(["ddr"]);
  expect(keys("Deutschland", "Reichsmark", 1933)).toEqual(["weimar", "drittes-reich"]);
  expect(keys("Deutschland", "Reichspfennig", 1948)).toEqual(["besatzung"]);
  expect(keys("Deutschland", "Euro", 2004)).toEqual(["euro"]);
  expect(epochCandidates("Deutschland", "Mark", null)).toEqual([]);
});

test("Münzzeichen nur in belegten Jahren", () => {
  expect(mintFor("J", 1970)).toBe("Hamburg");
  expect(mintFor("B", 1940)).toBe("Wien");
  expect(mintFor("H", 1900)).toBeNull();
});

test("Plausibilität: Widerspruch und Rückfrage statt Raten", () => {
  expect(validate(fiveMark)).toEqual([]);
  expect(validate({ ...fiveMark, currency: "Euro" }).some((i) => i.severity === "widerspruch" && i.field === "year")).toBe(true);
  expect(validate({ ...fiveMark, mintMark: "" }).map((i) => i.field)).toContain("mintMark");
  expect(validate(fiveMark, ["edge"]).map((i) => i.field)).toEqual(["edge"]);
  expect(validate(emptyAttributes).map((i) => i.field)).toEqual(["country", "denomination", "currency", "year", "material"]);
});

test("Dubletten nur bei vollständigen Merkmalen oder ähnlichem Foto", () => {
  expect(duplicateKey({ ...fiveMark, year: null })).toBeNull();
  expect(findDuplicates(coin({}), [coin({ id: "b" })])[0]?.reason).toBe("Gleiche Merkmale");
  expect(findDuplicates(coin({}), [coin({ id: "b", mintMark: "D" })])).toEqual([]);
  expect(hammingDistance("00ff", "01ff")).toBe(1);
});

test("Schmelzwert", () => {
  expect(metalOf("Silber 625")).toBe("XAG");
  expect(metalOf("Neusilber")).toBeNull();
  expect(metalOf("Nordisches Gold")).toBeNull();
  expect(meltValueEur(31.1034768, 1, 30, 0.9)).toBe(27);
});

test("Album und CSV", () => {
  expect(suggestAlbum(fiveMark)).toBe("Bundesrepublik (D-Mark)");
  expect(suggestAlbum({ ...fiveMark, year: null })).toBe("Noch einzuordnen");
  const csv = toCsv([coin({ notes: '=HYPERLINK("x")' })]);
  expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
});

test("Cent ist nicht automatisch Euro, DDR mit Aufschrift Deutschland wird nachgefragt", () => {
  expect(keys("USA", "Cent", 1965)).toEqual(["modern"]);
  expect(keys("USA", "Cent", 2005)).toEqual(["modern"]);
  expect(keys("Deutschland", "Cent", 2005)).toEqual(["euro"]);
  expect(epochCandidates("Deutschland", "Pfennig", 1950, "A").map((e) => e.key)).toEqual(["ddr", "brd-dm"]);
  expect(keys("Deutsches Kaiserreich", "Mark", 1890)).toEqual(["kaiserreich"]);
});

test("Preise in deutscher Schreibweise", () => {
  expect(parsePrice("1.250")).toBe(1250);
  expect(parsePrice("1.250,50")).toBe(1250.5);
  expect(parsePrice("12,50")).toBe(12.5);
  expect(parsePrice("abc")).toBeNaN();
});

test("Übersicht zählt nur belegte Preise", () => {
  const price = { id: "v", kind: "Händlerpreis" as const, fromEur: 10, toEur: 20, grade: null, source: "x", url: null, date: "2026-12-25" };
  const s = summarize([coin({ quantity: 2, purchaseEur: 8, values: [price] }), coin({ id: "b" })]);
  expect(s).toMatchObject({ pieces: 3, unpriced: 1, value: { from: 20, to: 40 }, paid: 16, gain: { from: 4, to: 24 }, compared: 2 });
  expect(summarize([coin({})]).gain).toBeNull();
});
