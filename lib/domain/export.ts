import { estimate } from "./appraisal";
import { gradeName } from "./grades";
import type { Coin } from "./types";

export const EXPORT_HEADERS = ["Land", "Nennwert", "Währung", "Jahr", "Münzzeichen", "Material", "Erhaltung", "Randschrift", "Besonderheiten", "Katalog", "Album", "Marktwert von (EUR)", "Marktwert bis (EUR)", "Quelle", "Stand", "Anzahl", "Kaufpreis je Stück (EUR)", "Eigene Schätzung (EUR)", "Auflage"];

/** Sammlerwerte ohne Schmelzwert: Spanne über alle belegten Preise. */
export function marketRange(coin: Pick<Coin, "values">) {
  const market = coin.values.filter((v) => v.kind !== "Schmelzwert");
  if (!market.length) return null;
  return {
    from: Math.min(...market.map((v) => v.fromEur)),
    to: Math.max(...market.map((v) => v.toEur)),
    sources: [...new Set(market.map((v) => v.source))].join(", "),
    date: market.map((v) => v.date).sort().at(-1)!,
  };
}

export function exportRow(c: Coin): (string | number)[] {
  const range = marketRange(c);
  return [c.country, c.denomination, c.currency, c.year ?? "", c.mintMark, c.material,
    c.grade ? gradeName(c.grade) : "", c.edge, c.notes, c.catalogRef, c.album,
    range?.from ?? "", range?.to ?? "", range?.sources ?? "", range?.date ?? "", c.quantity, c.purchaseEur ?? "", estimate(c)?.eur ?? "", c.mintage ?? ""];
}

/** Verhindert, dass Tabellenprogramme Texte als Formel ausführen. */
export const safeCell = (v: string | number) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export function toCsv(coins: Coin[]): string {
  const cell = (v: string | number) => {
    const s = typeof v === "number" ? String(v).replace(".", ",") : String(safeCell(v));
    return /[";\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return "\uFEFF" + [EXPORT_HEADERS, ...coins.map(exportRow)].map((row) => row.map(cell).join(";")).join("\r\n");
}
