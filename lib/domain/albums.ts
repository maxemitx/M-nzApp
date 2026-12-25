import { epochCandidates } from "./epochs";
import type { Attributes } from "./types";

/** Vorschlag für das Album. Wer ein eigenes Album wählt, behält es. */
export function suggestAlbum(a: Attributes): string {
  const epochs = epochCandidates(a.country, a.currency, a.year, a.mintMark);
  if (epochs.length !== 1) return "Noch einzuordnen";
  const [epoch] = epochs;
  if (epoch!.region === "Deutschland") return epoch!.name;
  if (!a.country.trim()) return "Noch einzuordnen";
  return epoch!.key === "euro" ? `Euro – ${a.country.trim()}` : a.country.trim();
}
