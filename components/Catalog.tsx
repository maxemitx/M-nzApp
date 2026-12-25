"use client";

import { useState } from "react";
import { api } from "@/lib/client/api";
import { numistaValue } from "@/lib/domain/numista";
import type { StoredCoin, Valuation } from "@/lib/domain/types";

type Types = { types: { id: number; title: string; issuer?: { name: string }; min_year?: number; max_year?: number }[] };
type Details = {
  type: { url: string; references?: { catalogue: { code: string }; number: string }[] };
  issues: { id: number; year?: number; gregorian_year?: number; mint_letter?: string; mintage?: number }[];
};
type Prices = { prices: { grade: string; price: number }[] };

export function Catalog({ coin, onPick }: { coin: StoredCoin; onPick: (patch: { catalogRef: string; catalogUrl: string; value: Valuation | null; mintage: number | null }) => void }) {
  const [types, setTypes] = useState<Types["types"]>([]);
  const [chosen, setChosen] = useState<{ id: number; details: Details } | null>(null);
  const [message, setMessage] = useState("");

  async function search() {
    setChosen(null);
    const q = [coin.country, coin.denomination, coin.currency, coin.year].filter(Boolean).join(" ");
    const r = await api<Types>(`/api/market?q=${encodeURIComponent(q)}`);
    if ("error" in r) return setMessage(r.error);
    setTypes(r.data.types);
    setMessage(r.data.types.length ? "Wähle den passenden Typ." : "Kein Katalogeintrag gefunden.");
  }

  async function choose(id: number) {
    const r = await api<Details>(`/api/market?type=${id}`);
    if ("error" in r) return setMessage(r.error);
    setChosen({ id, details: r.data });
    setMessage("Wähle die Ausgabe mit deinem Jahr und Münzzeichen.");
  }

  async function chooseIssue(issueId: number) {
    const { id, details } = chosen!;
    const reference = (details.type.references ?? []).map((x) => `${x.catalogue.code}# ${x.number}`).join(", ") || `Numista ${id}`;
    const r = await api<Prices>(`/api/market?type=${id}&issue=${issueId}`);
    const value = "data" in r && coin.grade ? numistaValue(id, issueId, coin.grade, details.type.url, r.data.prices, new Date().toISOString().slice(0, 10)) : null;
    onPick({
      catalogRef: reference.slice(0, 500),
      catalogUrl: details.type.url,
      value,
      mintage: details.issues.find((i) => i.id === issueId)?.mintage || null,
    });
    setTypes([]);
    setChosen(null);
    setMessage("error" in r ? r.error : value ? "Referenz und Schätzpreis übernommen." : coin.grade ? "Referenz übernommen. Für diese Erhaltung gibt es keinen Schätzpreis." : "Referenz übernommen. Für einen Schätzpreis fehlt der Erhaltungsgrad.");
  }

  const issues = chosen?.details.issues ?? [];
  return (
    <>
      <h2>Katalog</h2>
      {coin.catalogRef && <p>{coin.catalogUrl ? <a href={coin.catalogUrl} target="_blank" rel="noreferrer noopener">{coin.catalogRef}</a> : coin.catalogRef}</p>}
      <button className="quiet" onClick={search}>Im Katalog suchen</button>
      {message && <p className="notice" role="status">{message}</p>}
      {!chosen && types.map((t) => (
        <button key={t.id} className="quiet" onClick={() => choose(t.id)}>{t.title}, {t.issuer?.name} {t.min_year}–{t.max_year}</button>
      ))}
      {issues.map((i) => (
        <button key={i.id} className="quiet" onClick={() => chooseIssue(i.id)}>{i.gregorian_year ?? i.year ?? "ohne Jahr"} {i.mint_letter}</button>
      ))}
    </>
  );
}
