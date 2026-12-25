import { api } from "@/lib/client/api";
import { getCoin, saveCoin } from "@/lib/client/store";
import { addHistory, estimate, replaceValues } from "@/lib/domain/appraisal";
import { numistaValue } from "@/lib/domain/numista";
import type { StoredCoin, Valuation } from "@/lib/domain/types";

export type Sources = { recherche: boolean; katalog: boolean };
export async function sources(): Promise<Sources> {
  const r = await api<{ research: boolean; catalog: boolean }>("/api/status");
  return "data" in r ? { recherche: r.data.research, katalog: r.data.catalog } : { recherche: false, katalog: false };
}

/** Holt neue Preise und schreibt den Wertverlauf fort. Liest vor dem Speichern neu, damit keine Eingabe verloren geht. */
export async function refreshCoin(coin: StoredCoin, use: Sources): Promise<{ coin: StoredCoin; found: number } | { error: string }> {
  const today = new Date().toISOString().slice(0, 10);
  let found: Valuation[] = [];
  let mintage: number | null = null;
  let catalog: Valuation[] = [];
  const errors: string[] = [];
  if (use.recherche && coin.denomination) {
    const { country, denomination, currency, year, mintMark, material, grade } = coin;
    const r = await api<{ values: Valuation[]; mintage: number | null }>("/api/research", { method: "POST", body: JSON.stringify({ country, denomination, currency, year, mintMark, material, grade }) });
    if ("error" in r) errors.push(r.error);
    else ({ values: found, mintage } = r.data);
  }
  const picked = coin.values.map((v) => /^numista-(\d+)-(\d+)-/.exec(v.id)).find(Boolean);
  if (use.katalog && picked && coin.catalogUrl && coin.grade) {
    const r = await api<{ prices: { grade: string; price: number }[] }>(`/api/market?type=${picked[1]}&issue=${picked[2]}`);
    if ("error" in r) errors.push(r.error);
    else {
      const value = numistaValue(Number(picked[1]), Number(picked[2]), coin.grade, coin.catalogUrl, r.data.prices, today);
      if (value) catalog = [value];
    }
  }
  if (errors.length && !found.length && !catalog.length) return { error: errors[0]! };

  const current = await getCoin(coin.id);
  if (!current) return { error: "Die Münze wurde inzwischen gelöscht." };
  const values = replaceValues(replaceValues(current.values, "ki-", found), "numista-", catalog);
  const own = estimate({ values, grade: current.grade });
  const next: StoredCoin = {
    ...current, values, checkedAt: today,
    mintage: current.mintage ?? mintage,
    history: own ? addHistory(current.history ?? [], today, own.eur) : current.history ?? [],
  };
  await saveCoin(next);
  return { coin: next, found: found.length + catalog.length };
}
