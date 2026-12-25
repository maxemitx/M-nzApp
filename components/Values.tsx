"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { marketRange } from "@/lib/domain/export";
import { gradeName } from "@/lib/domain/grades";
import { meltValueEur, metalOf } from "@/lib/domain/melt";
import { parsePrice } from "@/lib/domain/number";
import { VALUE_KINDS, type StoredCoin, type Valuation } from "@/lib/domain/types";

export const eur = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
const today = () => new Date().toISOString().slice(0, 10);
type Spot = { usdPerOunce: number; eurPerUsd: number; updatedAt: string; source: string };

export function Values({ coin, onChange }: { coin: StoredCoin; onChange: (values: Valuation[]) => void }) {
  const metal = metalOf(coin.material);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [spotError, setSpotError] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!metal) return;
    api<Spot>(`/api/melt?metal=${metal}`).then((r) => ("error" in r ? setSpotError(r.error) : setSpot(r.data)));
  }, [metal]);

  const melt = spot && coin.weightG && coin.fineness ? meltValueEur(coin.weightG, coin.fineness, spot.usdPerOunce, spot.eurPerUsd) : null;
  const range = marketRange(coin);
  const max = Math.max(melt ?? 0, range?.to ?? 0, 0.01);
  const search = [coin.country, coin.denomination, coin.currency, coin.year, coin.mintMark].filter(Boolean).join(" ");

  function add(form: FormData) {
    const num = (key: string) => parsePrice(String(form.get(key) ?? ""));
    const from = num("from");
    const to = String(form.get("to") ?? "").trim() ? num("to") : from;
    const url = String(form.get("url") ?? "").trim();
    const source = String(form.get("source") ?? "").trim();
    if (!source || !(from > 0) || !(to >= from)) return setError("Gib eine Quelle und einen Preis an; „bis“ darf nicht kleiner als „von“ sein.");
    if (url && !/^https:\/\/\S+$/.test(url)) return setError("Der Link muss mit https:// beginnen.");
    setError("");
    onChange([...coin.values, { id: crypto.randomUUID(), kind: form.get("kind") as Valuation["kind"], fromEur: from, toEur: to, grade: coin.grade, source, url: url || null, date: today() }]);
  }

  return (
    <>
      <h2>Schmelzwert und Sammlerwert</h2>
      <div className="bar">
        <div>Schmelzwert: {melt !== null ? eur(melt) : !metal ? "kein Edelmetall erkannt" : spotError || (spot ? "Gewicht und Feingehalt fehlen" : "Kurs wird geladen …")}</div>
        {melt !== null && <span style={{ width: `${(melt / max) * 100}%` }} />}
      </div>
      {melt !== null && <p className="muted">Kursstand {new Date(spot!.updatedAt).toLocaleString("de-DE")}, {spot!.source}.</p>}
      <div className="bar collector">
        <div>Sammlerwert: {range ? `${eur(range.from)} bis ${eur(range.to)}` : "noch keine belegten Preise"}</div>
        {range && <span style={{ width: `${(range.to / max) * 100}%` }} />}
      </div>
      {coin.values.length > 0 && (
        <ul className="values">
          {coin.values.map((v) => (
            <li key={v.id}>
              <strong>{v.fromEur === v.toEur ? eur(v.fromEur) : `${eur(v.fromEur)} bis ${eur(v.toEur)}`}</strong>, {v.kind}
              <br />
              <span className="muted">{v.url ? <a href={v.url} rel="noreferrer noopener" target="_blank">{v.source}</a> : v.source}, {v.date}, {gradeName(v.grade)}</span>{" "}
              <button className="quiet" onClick={() => onChange(coin.values.filter((x) => x.id !== v.id))}>Entfernen</button>
            </li>
          ))}
        </ul>
      )}
      {search && (
        <p className="muted">
          Selbst nachsehen:{" "}
          <a target="_blank" rel="noreferrer noopener" href={`https://www.acsearch.info/search.html?term=${encodeURIComponent(search)}`}>Auktionsarchiv acsearch</a>,{" "}
          <a target="_blank" rel="noreferrer noopener" href={`https://www.ebay.de/sch/i.html?_nkw=${encodeURIComponent(search)}&LH_Sold=1&LH_Complete=1`}>verkaufte eBay-Artikel</a>
        </p>
      )}
      <form className="flip" action={add}>
        <label>Art<select name="kind" defaultValue="Auktionszuschlag">{VALUE_KINDS.filter((k) => k !== "Schmelzwert").map((k) => <option key={k}>{k}</option>)}</select></label>
        <div className="pair">
          <label>Preis von (EUR)<input name="from" inputMode="decimal" /></label>
          <label>bis (EUR)<input name="to" inputMode="decimal" /></label>
        </div>
        <label>Quelle<input name="source" maxLength={200} placeholder="Auktionshaus, Händler, Losnummer" /></label>
        <label>Link<input name="url" type="url" /></label>
        {error && <p className="notice" role="alert">{error}</p>}
        <button>Preis hinzufügen</button>
      </form>
    </>
  );
}
