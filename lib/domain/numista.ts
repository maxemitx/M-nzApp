import type { GradeCode, Valuation } from "./types";

/** Numista-Stufen zur deutschen Skala, nur als Näherung. */
const NUMISTA_GRADES: Record<GradeCode, string[]> = { st: ["unc"], vz: ["xf", "au"], ss: ["vf"], s: ["f"], sge: ["vg"], ge: ["g"] };

export function numistaValue(typeId: number, issueId: number, grade: GradeCode, url: string, prices: { grade: string; price: number }[], date: string): Valuation | null {
  const matches = prices.filter((p) => NUMISTA_GRADES[grade].includes(p.grade)).map((p) => p.price);
  return matches.length
    ? { id: `numista-${typeId}-${issueId}-${grade}`, kind: "Katalogschätzung", fromEur: Math.min(...matches), toEur: Math.max(...matches), grade, source: "Numista", url, date }
    : null;
}
