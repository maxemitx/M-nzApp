import { expect, test } from "@playwright/test";
import { estimate, isStale, rarity, replaceValues } from "../../lib/domain/appraisal";
import type { Valuation } from "../../lib/domain/types";
import { parseResearch } from "../../lib/server/research";

const v = (kind: Valuation["kind"], eur: number, grade: Valuation["grade"] = null, id = `${kind}${eur}`): Valuation => ({ id, kind, fromEur: eur, toEur: eur, grade, source: "x", url: null, date: "2026-12-25" });

test("Schätzung: Zuschläge zählen mehr, Ausreißer und fremde Erhaltung nicht", () => {
  expect(estimate({ grade: "ss", values: [] })).toBeNull();
  expect(estimate({ grade: "ss", values: [v("Auktionszuschlag", 10), v("Angebotspreis", 30), v("Angebotspreis", 40)] })?.eur).toBe(10);
  expect(estimate({ grade: "ss", values: [v("Händlerpreis", 5, "ss"), v("Händlerpreis", 80, "st")] })?.eur).toBe(5);
  expect(estimate({ grade: "ss", values: [v("Händlerpreis", 80, "st")] })).toBeNull();
  expect(estimate({ grade: null, values: [v("Händlerpreis", 4), v("Händlerpreis", 5), v("Händlerpreis", 6), v("Händlerpreis", 900)] })?.eur).toBe(5);
});

test("Seltenheit, Alter der Prüfung und Ersetzen der Preise", () => {
  expect(rarity(null)).toBeNull();
  expect(rarity(50_000)).toBe("selten");
  expect(rarity(20_000_000)).toBe("häufig");
  expect(isStale(null, "2026-12-25")).toBe(true);
  expect(isStale("2026-12-20", "2026-12-25")).toBe(false);
  const own = v("Händlerpreis", 1, null, "hand");
  const old = v("Angebotspreis", 2, null, "ki-old");
  expect(replaceValues([own, old], "ki-", [])).toEqual([own, old]);
  expect(replaceValues([own, old], "ki-", [v("Angebotspreis", 3, null, "ki-new")]).map((x) => x.id)).toEqual(["hand", "ki-new"]);
});

test("Recherche: nur Preise mit echter Quelle aus der Websuche", () => {
  const text = '```json\n{"preise":[{"art":"Händlerpreis","vonEur":4,"seite":"www.ma-shops.de","erhaltung":"ss"},{"art":"Händlerpreis","vonEur":99,"seite":"erfunden.de"},{"art":"Unsinn","vonEur":1,"seite":"ma-shops.de"}],"auflage":1200000}\n```';
  const r = parseResearch(text, [{ url: "https://vertexaisearch.cloud.google.com/abc", title: "ma-shops.de" }], "2026-12-25");
  expect(r.values.map((x) => x.fromEur)).toEqual([4]);
  expect(r.values[0]!.url).toContain("https://");
  expect(r.mintage).toBe(1200000);
  expect(parseResearch("kein JSON", [], "2026-12-25")).toEqual({ values: [], mintage: null });
});
