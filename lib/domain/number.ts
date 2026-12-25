/** Preis in deutscher Schreibweise: "1.250" sind eintausendzweihundertfünfzig, "12,50" zwölf fünfzig. */
export function parsePrice(input: string): number {
  const s = input.trim().replace(/\s|€/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replaceAll(".", "").replace(",", "."));
  return /^\d+([.,]\d+)?$/.test(s) ? Number(s.replace(",", ".")) : Number.NaN;
}
