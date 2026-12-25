import type { Coin, Valuation } from "./types";

/** Erzielte Preise zählen mehr als Forderungen. */
const WEIGHT: Record<Valuation["kind"], number> = { "Auktionszuschlag": 1, "Händlerpreis": 0.7, "Katalogschätzung": 0.7, "Angebotspreis": 0.3, "Schmelzwert": 0 };
export const MAX_AGE_DAYS = 30;

const mid = (v: Valuation) => (v.fromEur + v.toEur) / 2;

function weightedMedian(points: { eur: number; weight: number }[]) {
  const sorted = [...points].sort((a, b) => a.eur - b.eur);
  const half = sorted.reduce((n, p) => n + p.weight, 0) / 2;
  let sum = 0;
  for (let i = 0; i < sorted.length; i++) {
    sum += sorted[i]!.weight;
    if (Math.abs(sum - half) < 1e-9 && sorted[i + 1]) return (sorted[i]!.eur + sorted[i + 1]!.eur) / 2;
    if (sum > half) return sorted[i]!.eur;
  }
  return sorted.at(-1)!.eur;
}

export type Estimate = { eur: number; used: number; confidence: "gering" | "mittel" | "gut"; onlyAsking: boolean };

/**
 * Eigene Schätzung aus den belegten Preisen, ohne erfundene Zahlen: gewichteter Median.
 * Preise einer anderen Erhaltung zählen nicht.
 */
export function estimate(coin: Pick<Coin, "values" | "grade">): Estimate | null {
  const market = coin.values.filter((v) => WEIGHT[v.kind] > 0 && mid(v) > 0);
  const same = market.filter((v) => coin.grade && v.grade === coin.grade);
  let used = same.length ? [...same, ...market.filter((v) => !v.grade)] : market.filter((v) => !v.grade || !coin.grade);
  if (!used.length) return null;
  if (used.length >= 4) {
    const centre = weightedMedian(used.map((v) => ({ eur: mid(v), weight: 1 })));
    used = used.filter((v) => mid(v) >= centre / 3 && mid(v) <= centre * 3);
  }
  const eur = Math.round(weightedMedian(used.map((v) => ({ eur: mid(v), weight: WEIGHT[v.kind] }))) * 100) / 100;
  const onlyAsking = used.every((v) => v.kind === "Angebotspreis");
  const sold = used.some((v) => v.kind === "Auktionszuschlag");
  const confidence = onlyAsking || used.length < 3 ? "gering" : used.length >= 6 && sold ? "gut" : "mittel";
  return { eur, used: used.length, confidence, onlyAsking };
}

/** Grobe Einteilung nur nach Auflage; Erhaltung und Nachfrage zeigt erst der Preis. */
export function rarity(mintage: number | null) {
  if (!mintage) return null;
  if (mintage >= 10_000_000) return "häufig";
  if (mintage >= 1_000_000) return "verbreitet";
  if (mintage >= 100_000) return "knapp";
  return "selten";
}

export function isStale(checkedAt: string | null, today: string) {
  return !checkedAt || (Date.parse(today) - Date.parse(checkedAt)) / 86_400_000 >= MAX_AGE_DAYS;
}

export function addHistory(history: Coin["history"], date: string, eur: number) {
  return [...history.filter((h) => h.date !== date), { date, eur }].slice(-120);
}

/** Neue Treffer ersetzen nur die Preise derselben automatischen Quelle. Ohne Treffer bleibt alles stehen. */
export function replaceValues(values: Valuation[], prefix: "ki-" | "numista-", found: Valuation[]) {
  return found.length ? [...values.filter((v) => !v.id.startsWith(prefix)), ...found].slice(-50) : values;
}
