import { epochCandidates } from "./epochs";
import { isEuro, isGermany, mintFor } from "./germany";
import type { AttributeKey, Attributes } from "./types";

/** "widerspruch": Angaben passen nicht zusammen. "rueckfrage": Angabe fehlt oder ist unsicher. */
export type Issue = { field: AttributeKey; severity: "widerspruch" | "rueckfrage"; message: string };

const QUESTIONS: Partial<Record<AttributeKey, string>> = {
  country: "Welcher Staat steht auf der Münze?",
  denomination: "Welcher Nennwert steht auf der Münze?",
  currency: "Welche Währung steht auf der Münze?",
  year: "Welche Jahreszahl steht auf der Münze? Bitte mit Lupe prüfen.",
  mintMark: "Welches Münzzeichen (kleiner Buchstabe) siehst du?",
  material: "Welche Farbe hat das Metall, und ist die Münze magnetisch?",
  edge: "Was steht oder ist auf dem Rand? Bitte fotografiere oder beschreibe ihn.",
};
const REQUIRED: AttributeKey[] = ["country", "denomination", "currency", "year", "material"];

export function validate(a: Attributes, uncertain: AttributeKey[] = [], now = new Date().getFullYear()): Issue[] {
  const issues: Issue[] = [];
  const add = (field: AttributeKey, severity: Issue["severity"], message: string) => issues.push({ field, severity, message });

  for (const field of REQUIRED) {
    if (a[field] === null || a[field] === "") add(field, "rueckfrage", QUESTIONS[field]!);
  }
  for (const field of new Set(uncertain)) {
    if (!issues.some((i) => i.field === field)) add(field, "rueckfrage", QUESTIONS[field] ?? `Bitte prüfe die Angabe „${field}“.`);
  }

  const { year } = a;
  if (year !== null) {
    if (year > now || year < -700) add("year", "widerspruch", `Das Jahr ${year} ist nicht möglich.`);
    if (isEuro(a.currency, a.country, year) && year < 1999) add("year", "widerspruch", `Euromünzen gibt es nicht mit der Jahreszahl ${year}.`);
    if (/deutsche mark|^dm$/i.test(a.currency.trim()) && (year < 1948 || year > 2001)) add("year", "widerspruch", `Die D-Mark passt nicht zum Jahr ${year}.`);
    if (/reichs(mark|pfennig)/i.test(a.currency) && (year < 1924 || year > 1948)) add("year", "widerspruch", `Die Reichsmark passt nicht zum Jahr ${year}.`);

    if (isGermany(a.country)) {
      const mark = a.mintMark.trim().toUpperCase();
      if (!mark && year >= 1871) add("mintMark", "rueckfrage", QUESTIONS.mintMark!);
      else if (mark && year >= 1871 && !mintFor(mark, year)) add("mintMark", "widerspruch", `Das Münzzeichen ${mark} ist für ${year} nicht belegt.`);
      const epochs = epochCandidates(a.country, a.currency, year, mark);
      if (epochs.length > 1) {
        add("country", "rueckfrage", epochs.some((e) => e.key === "ddr")
          ? `Münzzeichen ${mark} im Jahr ${year} spricht für die DDR. Trage als Land „DDR“ ein, wenn es eine DDR-Münze ist.`
          : `${year} fällt in zwei Epochen. Welches Motiv zeigt die Münze (Adler, Hakenkreuz, Besatzungsausgabe)?`);
      }
    }
  }
  return issues;
}
