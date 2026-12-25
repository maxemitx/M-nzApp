export const TROY_OUNCE_G = 31.1034768;
export type Metal = "XAU" | "XAG" | "XPT" | "XPD";

export function metalOf(material: string): Metal | null {
  const m = material.toLowerCase();
  if (/neusilber|nickel silver/.test(m)) return null;
  if (/gold|\bau\b/.test(m) && !/nordisch|nordic/.test(m)) return "XAU";
  if (/silber|silver|\bag\b/.test(m)) return "XAG";
  if (/platin/.test(m)) return "XPT";
  if (/palladium/.test(m)) return "XPD";
  return null;
}

export function meltValueEur(weightG: number, fineness: number, usdPerOunce: number, eurPerUsd: number): number {
  return Math.round(((weightG * fineness) / TROY_OUNCE_G) * usdPerOunce * eurPerUsd * 100) / 100;
}
