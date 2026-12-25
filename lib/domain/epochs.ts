import { isEuro, isGdr, isGermany } from "./germany";

export type Epoch = { key: string; name: string; region: "Deutschland" | "Allgemein"; from: number | null; to: number | null };

export const EPOCHS: Epoch[] = [
  { key: "altdeutsch", name: "Altdeutsche Staaten", region: "Deutschland", from: null, to: 1870 },
  { key: "kaiserreich", name: "Deutsches Kaiserreich", region: "Deutschland", from: 1871, to: 1918 },
  { key: "weimar", name: "Weimarer Republik", region: "Deutschland", from: 1919, to: 1933 },
  { key: "drittes-reich", name: "Nationalsozialismus", region: "Deutschland", from: 1933, to: 1945 },
  { key: "besatzung", name: "Besatzungszeit", region: "Deutschland", from: 1945, to: 1948 },
  { key: "brd-dm", name: "Bundesrepublik (D-Mark)", region: "Deutschland", from: 1948, to: 2001 },
  { key: "ddr", name: "DDR", region: "Deutschland", from: 1948, to: 1990 },
  { key: "euro", name: "Euro", region: "Allgemein", from: 1999, to: null },
  { key: "antike-mittelalter", name: "Antike und Mittelalter", region: "Allgemein", from: null, to: 1500 },
  { key: "neuzeit", name: "1501 bis 1900", region: "Allgemein", from: 1501, to: 1900 },
  { key: "modern", name: "Ab 1901", region: "Allgemein", from: 1901, to: null },
];

const byKey = (key: string) => EPOCHS.find((e) => e.key === key)!;

/** Leere Liste: nicht bestimmbar. Mehrere Treffer: die App muss nachfragen. */
export function epochCandidates(country: string, currency: string, year: number | null, mintMark = ""): Epoch[] {
  if (year === null) return [];
  if (isEuro(currency, country, year)) return year >= 1999 ? [byKey("euro")] : [];
  if (isGdr(country)) return year >= 1948 && year <= 1990 ? [byKey("ddr")] : [];
  if (isGermany(country)) {
    // A (und E bis 1953) vor 1990 trägt kein Westgeld, wohl aber DDR-Münzen mit der Aufschrift "Deutschland".
    const mark = mintMark.trim().toUpperCase();
    if (year >= 1948 && year <= 1989 && (mark === "A" || (mark === "E" && year <= 1953))) return [byKey("ddr"), byKey("brd-dm")];
    // In der DM-Zeit trennt erst der Ländername (BRD oder DDR) die beiden Staaten.
    if (year >= 1949 && year <= 2001) return [byKey("brd-dm")];
    if (year === 1948) return /deutsche mark|pfennig|dm/i.test(currency) && !/reich/i.test(currency) ? [byKey("brd-dm")] : [byKey("besatzung")];
    return EPOCHS.filter((e) => e.region === "Deutschland" && e.key !== "ddr" && e.key !== "brd-dm"
      && (e.from === null || year >= e.from) && (e.to === null || year <= e.to));
  }
  if (!country.trim()) return [];
  return [byKey(year <= 1500 ? "antike-mittelalter" : year <= 1900 ? "neuzeit" : "modern")];
}
