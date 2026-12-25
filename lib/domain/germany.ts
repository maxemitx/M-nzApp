export const isGermany = (country: string) => /^(de|deutschland|germany|brd|bundesrepublik deutschland|deutsches reich)$/i.test(country.trim());
export const isGdr = (country: string) => /^(ddr|dd|deutsche demokratische republik)$/i.test(country.trim());
export const isEuro = (currency: string) => /euro|cent|€/i.test(currency.trim());

/** Deutsche Münzzeichen mit den Jahren, in denen die Prägestätte dafür gezeichnet hat. */
export const MINT_MARKS: Record<string, { mint: string; from: number; to: number }[]> = {
  A: [{ mint: "Berlin", from: 1871, to: 9999 }],
  B: [{ mint: "Hannover", from: 1871, to: 1878 }, { mint: "Wien", from: 1938, to: 1944 }],
  C: [{ mint: "Frankfurt am Main", from: 1871, to: 1879 }],
  D: [{ mint: "München", from: 1871, to: 9999 }],
  E: [{ mint: "Dresden", from: 1871, to: 1886 }, { mint: "Muldenhütten", from: 1887, to: 1953 }],
  F: [{ mint: "Stuttgart", from: 1871, to: 9999 }],
  G: [{ mint: "Karlsruhe", from: 1871, to: 9999 }],
  H: [{ mint: "Darmstadt", from: 1872, to: 1882 }],
  J: [{ mint: "Hamburg", from: 1873, to: 9999 }],
};

/** Prägestätte zu Münzzeichen und Jahr; null, wenn die Kombination nicht belegt ist. */
export function mintFor(mark: string, year: number | null): string | null {
  if (year === null) return null;
  const entry = MINT_MARKS[mark.trim().toUpperCase()]?.find((m) => year >= m.from && year <= m.to);
  return entry?.mint ?? null;
}
