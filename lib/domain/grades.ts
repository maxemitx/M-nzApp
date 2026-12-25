import type { GradeCode } from "./types";

export const GRADES: { code: GradeCode; name: string; rank: number; traits: string }[] = [
  { code: "st", name: "Stempelglanz", rank: 1, traits: "Kein Umlauf, voller Prägeglanz, höchstens leichte Kontaktmarken." },
  { code: "vz", name: "Vorzüglich", rank: 2, traits: "Kaum Umlauf, nur die höchsten Stellen leicht berieben." },
  { code: "ss", name: "Sehr schön", rank: 3, traits: "Sichtbarer Umlauf, alle Details noch klar erkennbar." },
  { code: "s", name: "Schön", rank: 4, traits: "Deutlich abgenutzt, Hauptmotive erkennbar, feine Details fehlen." },
  { code: "sge", name: "Sehr gut erhalten", rank: 5, traits: "Stark abgenutzt, Umrisse und Schrift weitgehend lesbar." },
  { code: "ge", name: "Gut erhalten", rank: 6, traits: "Sehr stark abgenutzt oder beschädigt, gerade noch bestimmbar." },
];

export const gradeName = (code: GradeCode | null) => GRADES.find((g) => g.code === code)?.name ?? "Nicht bestimmt";
