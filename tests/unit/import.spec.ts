import { expect, test } from "@playwright/test";
import { parseImport } from "../../lib/domain/import";

const base = { id: "a", createdAt: "", country: "Deutschland", denomination: "10", currency: "Pfennig", year: 1912, mintMark: "G", mint: "", material: "", fineness: null, weightG: null, diameterMm: null, edge: "", notes: "", uncertain: [], grade: null, proof: false, conditionNotes: "", catalogRef: "", catalogUrl: null, album: "x", status: "manuell", imageHash: null, values: [], photos: { front: null, back: null } };
const price = { id: "recherche-1", kind: "Katalogschätzung", fromEur: 1, toEur: 2, grade: "ss", source: "x", url: null, date: "2026-12-25" };

test("Import ergänzt Preise und Erhaltung, ohne eigene Angaben zu überschreiben", () => {
  const file = JSON.stringify({ coins: [{ ...base, grade: "ss", values: [price] }] });
  const own = parseImport(JSON.stringify({ coins: [{ ...base, notes: "meine Notiz" }] }), [])!.add[0]!;
  const first = parseImport(file, [own])!;
  expect(first.update[0]).toMatchObject({ grade: "ss", notes: "meine Notiz" });
  expect(first.update[0]!.values).toHaveLength(1);
  expect(parseImport(file, first.update)).toMatchObject({ add: [], update: [], skipped: 1 });
});
