import type { Attributes, Coin } from "./types";

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** null, solange ein bestimmendes Merkmal fehlt: dann lässt sich keine Dublette feststellen. */
export function duplicateKey(a: Attributes): string | null {
  if (!a.country.trim() || !a.denomination.trim() || !a.currency.trim() || a.year === null) return null;
  return [a.country, a.denomination, a.currency, String(a.year), a.mintMark].map(norm).join("|");
}

export function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY;
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16);
    while (x) { distance += x & 1; x >>= 1; }
  }
  return distance;
}

export type Duplicate = { coin: Coin; reason: "Gleiche Merkmale" | "Sehr ähnliches Foto" };

/** Liefert nur Hinweise. Zusammengeführt oder gelöscht wird nie automatisch. */
export function findDuplicates(coin: Coin, all: Coin[]): Duplicate[] {
  const key = duplicateKey(coin);
  return all.filter((c) => c.id !== coin.id).flatMap((c): Duplicate[] => {
    if (key && duplicateKey(c) === key) return [{ coin: c, reason: "Gleiche Merkmale" }];
    if (coin.imageHash && c.imageHash && hammingDistance(coin.imageHash, c.imageHash) <= 6) return [{ coin: c, reason: "Sehr ähnliches Foto" }];
    return [];
  });
}
