"use client";

import { GRADES } from "@/lib/domain/grades";
import { mintFor, isGermany } from "@/lib/domain/germany";
import { parsePrice } from "@/lib/domain/number";
import type { AttributeKey, Attributes, GradeCode } from "@/lib/domain/types";

export type Draft = Attributes & { grade: GradeCode | null; proof: boolean; conditionNotes: string; album: string; quantity: number; purchaseEur: number | null };

const TEXT: [AttributeKey, string][] = [
  ["country", "Land"], ["denomination", "Nennwert"], ["currency", "Währung"], ["year", "Prägejahr"],
  ["mintMark", "Münzzeichen"], ["mint", "Prägestätte"], ["material", "Material"], ["fineness", "Feingehalt (z. B. 0,625)"],
  ["weightG", "Gewicht in g"], ["diameterMm", "Durchmesser in mm"], ["edge", "Randschrift"], ["notes", "Besonderheiten, Fehlprägung"],
];
const NUMERIC: AttributeKey[] = ["year", "fineness", "weightG", "diameterMm"];

/** Zahlen werden als Text eingegeben, damit Komma und halbe Eingaben erhalten bleiben. */
export type FormState = Omit<Draft, "year" | "fineness" | "weightG" | "diameterMm" | "quantity" | "purchaseEur"> & { year: string; fineness: string; weightG: string; diameterMm: string; quantity: string; purchaseEur: string };

const str = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));
/** Nur die Formularfelder übernehmen: Preise, Katalog und Fotos dürfen nie aus dem Formular zurückfließen. */
export const toForm = (d: Draft): FormState => ({
  country: d.country, denomination: d.denomination, currency: d.currency, mintMark: d.mintMark, mint: d.mint,
  material: d.material, edge: d.edge, notes: d.notes, grade: d.grade, proof: d.proof, conditionNotes: d.conditionNotes, album: d.album,
  year: str(d.year), fineness: str(d.fineness), weightG: str(d.weightG), diameterMm: str(d.diameterMm),
  quantity: String(d.quantity), purchaseEur: str(d.purchaseEur),
});

export function fromForm(f: FormState): Draft {
  const num = (s: string, ok: (n: number) => boolean) => {
    const n = Number(s.trim().replace(",", "."));
    return s.trim() && Number.isFinite(n) && ok(n) ? n : null;
  };
  const year = num(f.year, Number.isInteger);
  const fineness = num(f.fineness, (n) => n > 0 && n <= 1000);
  return {
    ...f,
    year,
    quantity: num(f.quantity, (n) => Number.isInteger(n) && n >= 1 && n <= 10000) ?? 1,
    purchaseEur: Number.isFinite(parsePrice(f.purchaseEur)) ? parsePrice(f.purchaseEur) : null,
    // 625 (Tausendstel) und 0,625 sind beide üblich.
    fineness: fineness !== null && fineness > 1 ? fineness / 1000 : fineness,
    weightG: num(f.weightG, (n) => n > 0),
    diameterMm: num(f.diameterMm, (n) => n > 0),
    mint: f.mint || (isGermany(f.country) ? mintFor(f.mintMark, year) ?? "" : ""),
  };
}

export function CoinForm({ value, asked, onChange }: { value: FormState; asked: AttributeKey[]; onChange: (next: FormState) => void }) {
  const set = (patch: Partial<FormState>) => onChange({ ...value, ...patch });
  return (
    <div className="flip">
      <div className="pair">
        {TEXT.map(([key, label]) => (
          <label key={key} className={asked.includes(key) ? "asked" : undefined}>
            {label}
            <input
              value={value[key as keyof FormState] as string}
              inputMode={NUMERIC.includes(key) ? "decimal" : undefined}
              maxLength={500}
              onChange={(e) => set({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label>
        Erhaltungsgrad
        <select value={value.grade ?? ""} onChange={(e) => set({ grade: (e.target.value || null) as GradeCode | null })}>
          <option value="">Nicht bestimmt</option>
          {GRADES.map((g) => <option key={g.code} value={g.code}>{g.name} ({g.code})</option>)}
        </select>
      </label>
      {value.grade && <p className="muted">{GRADES.find((g) => g.code === value.grade)!.traits}</p>}
      <label className="check"><input type="checkbox" checked={value.proof} onChange={(e) => set({ proof: e.target.checked })} />Polierte Platte (Herstellungsart)</label>
      <label>Zustandsbeschreibung<textarea maxLength={2000} value={value.conditionNotes} onChange={(e) => set({ conditionNotes: e.target.value })} /></label>
      <div className="pair">
        <label>Anzahl<input inputMode="numeric" value={value.quantity} onChange={(e) => set({ quantity: e.target.value })} /></label>
        <label>Kaufpreis je Stück (EUR)<input inputMode="decimal" value={value.purchaseEur} onChange={(e) => set({ purchaseEur: e.target.value })} /></label>
      </div>
      <label>Album<input maxLength={100} value={value.album} placeholder="wird automatisch gewählt" onChange={(e) => set({ album: e.target.value })} /></label>
    </div>
  );
}
