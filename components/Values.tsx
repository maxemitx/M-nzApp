"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { refreshCoin, sources, type Sources } from "@/lib/client/refresh";
import { estimate, isStale, rarity } from "@/lib/domain/appraisal";
import { marketRange } from "@/lib/domain/export";
import { gradeName } from "@/lib/domain/grades";
import { meltValueEur, metalOf } from "@/lib/domain/melt";
import { parsePrice } from "@/lib/domain/number";
import { VALUE_KINDS, type StoredCoin, type Valuation } from "@/lib/domain/types";

export const eur = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
const today = () => new Date().toISOString().slice(0, 10);
type Spot = { usdPerOunce: number; eurPerUsd: number; updatedAt: string; source: string };

/** Jede Münze wird je Seitenaufruf höchstens einmal von selbst geprüft. */
const checked = new Set<string>();

export function Values({ coin, onChange, onRefreshed }: { coin: StoredCoin; onChange: (values: Valuation[]) => void; onRefreshed: (coin: StoredCoin) => void }) {
  const metal = metalOf(coin.material);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [spotError, setSpotError] = useState("");
  const [error, setError] = useState("");
  const [use, setUse] = useState<Sources | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function refresh(using: Sources) {
    setBusy(true);
    setNote("Preise werden gesucht …");
    const r = await refreshCoin(coin, using).catch(() => ({ error: "Speichern fehlgeschlagen." }));
    setBusy(false);
    if ("error" in r) return setNote(r.error);
    onRefreshed(r.coin);
    setNote(r.found ? `${r.found} ${r.found === 1 ? "Preis" : "Preise"} gefunden.` : "Keine belegten Preise gefunden. Nutze die Suchlinks.");
  }

  useEffect(() => {
    sources().then((s) => {
      setUse(s);
      if (s.recherche && !checked.has(coin.id) && isStale(coin.checkedAt ?? null, today())) {
        checked.add(coin.id);
        refresh(s);
      }
    });
  // Nur beim Öffnen der Münze.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coin.id]);

  useEffect(() => {
    if (!metal) return;
    api<Spot>(`/api/melt?metal=${metal}`).then((r) => ("error" in r ? setSpotError(r.error) : setSpot(r.data)));
  }, [metal]);

  const melt = spot && coin.weightG && coin.fineness ? meltValueEur(coin.weightG, coin.fineness, spot.usdPerOunce, spot.eurPerUsd) : null;
  const range = marketRange(coin);
  const own = estimate(coin);
  // Silber- und Goldmünzen sind nie weniger wert als ihr Metall.
  const appraisal = own ? Math.max(own.eur, melt ?? 0) : melt;
  const history = coin.history ?? [];
  const previous = history.at(-2);
  const rare = rarity(coin.mintage ?? null);
  const max = Math.max(melt ?? 0, range?.to ?? 0, 0.01);
  const search = [coin.country, coin.denomination, coin.currency, coin.year, coin.mintMark].filter(Boolean).join(" ");
  const q = encodeURIComponent(search);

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
        <div>Sammlerwert: {range ? `${eur(range.from)} bis ${eur(range.to)}` : "noch keine belegten Preise"}{appraisal !== null && ` (Schätzung: ${eur(appraisal)})`}</div>
        {range && <span style={{ width: `${(range.to / max) * 100}%` }} />}
      </div>
      {own && <p className="muted">Schätzung aus {own.used} {own.used === 1 ? "Preis" : "Preisen"}, Sicherheit {own.confidence}{own.onlyAsking ? "; nur Angebotspreise, eher zu hoch" : ""}.</p>}
      <p className="muted">
        Auflage: {coin.mintage ? `${coin.mintage.toLocaleString("de-DE")} (${rare})` : "unbekannt"}
        {coin.checkedAt && `. Zuletzt geprüft: ${coin.checkedAt}`}
        {previous && own && `. Seit ${previous.date}: ${history.at(-1)!.eur > previous.eur ? "gestiegen" : history.at(-1)!.eur < previous.eur ? "gefallen" : "unverändert"} (vorher ${eur(previous.eur)})`}
      </p>
      {history.length > 1 && (
        <details>
          <summary>Wertverlauf</summary>
          <ul className="values">{history.toReversed().map((h) => <li key={h.date}>{h.date}: {eur(h.eur)}</li>)}</ul>
        </details>
      )}
      {use && (use.recherche || use.katalog) && <button className="quiet" disabled={busy} onClick={() => refresh(use)}>{busy ? "Wird gesucht …" : "Wert jetzt neu prüfen"}</button>}
      {use && !use.recherche && <p className="muted">Die automatische Preisrecherche ist aus. Nutze die Suchlinks oder den Katalog.</p>}
      {note && <p className="notice" role="status">{note}</p>}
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
          {[
            ["Auktionsarchiv acsearch", `https://www.acsearch.info/search.html?term=${q}`],
            ["Auktionen NumisBids", `https://www.numisbids.com/searchall.php?searchall=${q}`],
            ["Händler MA-Shops", `https://www.ma-shops.de/shops/search.php?searchstr=${q}`],
            ["verkaufte eBay-Artikel", `https://www.ebay.de/sch/i.html?_nkw=${q}&LH_Sold=1&LH_Complete=1`],
            ["Kleinanzeigen", `https://www.kleinanzeigen.de/s-suchanfrage.html?keywords=${q}`],
            ["Sammlerkatalog Numista", `https://de.numista.com/catalogue/index.php?r=${q}`],
          ].map(([label, url], i) => <span key={label}>{i > 0 && ", "}<a target="_blank" rel="noreferrer noopener" href={url}>{label}</a></span>)}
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
