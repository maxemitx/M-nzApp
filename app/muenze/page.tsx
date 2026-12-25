"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Catalog } from "@/components/Catalog";
import { CoinForm, fromForm, toForm, type FormState } from "@/components/CoinForm";
import { eur, Values } from "@/components/Values";
import { api } from "@/lib/client/api";
import { allCoins, deleteCoin, getCoin, saveCoin } from "@/lib/client/store";
import { suggestAlbum } from "@/lib/domain/albums";
import { findDuplicates, type Duplicate } from "@/lib/domain/duplicates";
import { epochCandidates } from "@/lib/domain/epochs";
import { isGermany, mintFor } from "@/lib/domain/germany";
import type { StoredCoin } from "@/lib/domain/types";
import { validate } from "@/lib/domain/validate";

function CoinView({ id }: { id: string }) {
  const router = useRouter();
  const [coin, setCoin] = useState<StoredCoin | null | undefined>(undefined);
  const [form, setForm] = useState<FormState | null>(null);
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [message, setMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    getCoin(id).then(async (found) => {
      setCoin(found ?? null);
      if (found) setDuplicates(findDuplicates(found, await allCoins()));
    }, () => setCoin(null));
  }, [id]);

  if (coin === undefined) return <p>Wird geladen …</p>;
  if (coin === null) return <p>Diese Münze gibt es auf diesem Gerät nicht. <Link href="/">Zur Sammlung</Link></p>;

  async function update(next: StoredCoin) {
    try {
      await saveCoin(next);
      setCoin(next);
      setDuplicates(findDuplicates(next, await allCoins()));
      return true;
    } catch {
      setMessage("Speichern fehlgeschlagen.");
      return false;
    }
  }

  async function saveForm() {
    const draft = fromForm(form!);
    const old = coin!;
    // Was automatisch gesetzt war, wird nach einer Korrektur neu bestimmt.
    const autoAlbum = !draft.album.trim() || draft.album === suggestAlbum(old);
    if (draft.mint === old.mint && old.mint === (mintFor(old.mintMark, old.year) ?? "")) {
      draft.mint = (isGermany(draft.country) && mintFor(draft.mintMark, draft.year)) || "";
    }
    const uncertain = old.uncertain.filter((k) => draft[k] === old[k]);
    const next: StoredCoin = { ...old, ...draft, uncertain, album: autoAlbum ? suggestAlbum(draft) : draft.album.trim(), status: validate(draft, uncertain).length ? "Rückfrage offen" : "bestätigt" };
    if (await update(next)) setForm(null);
  }

  async function syncNotion() {
    setSyncing(true);
    setMessage("Wird an Notion gesendet …");
    const { photos: _, ...data } = coin!;
    const result = await api<{ url: string }>("/api/notion", { method: "POST", body: JSON.stringify(data) });
    setMessage("error" in result ? result.error : "In Notion gespeichert.");
    setSyncing(false);
  }

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    await deleteCoin(coin!.id);
    router.push("/");
  }

  const epochs = epochCandidates(coin.country, coin.currency, coin.year, coin.mintMark);
  const open = validate(coin, coin.uncertain);
  const facts: [string, string | number | null][] = [
    ["Land", coin.country], ["Prägejahr", coin.year], ["Prägestätte", [coin.mint, coin.mintMark].filter(Boolean).join(", ")],
    ["Material", coin.material], ["Anzahl", coin.quantity], ["Kaufpreis je Stück", coin.purchaseEur === null ? null : eur(coin.purchaseEur)], ["Epoche", epochs.length === 1 ? epochs[0]!.name : "offen"], ["Album", coin.album], ["Status", coin.status],
  ];

  return (
    <>
      <h1>{[coin.denomination, coin.currency].filter(Boolean).join(" ") || "Unbestimmte Münze"}</h1>
      <div className="photos">
        {coin.photos.front && <img src={coin.photos.front} alt="Vorderseite" />}
        {coin.photos.back && <img src={coin.photos.back} alt="Rückseite" />}
      </div>
      {duplicates.length > 0 && (
        <p className="notice">Mögliche Dublette: {duplicates.map((d) => <Link key={d.coin.id} href={`/muenze?id=${d.coin.id}`}>{d.coin.denomination} {d.coin.currency} {d.coin.year} </Link>)}</p>
      )}
      {open.length > 0 && !form && <div className="notice"><strong>Noch offen:</strong><ul>{open.map((i) => <li key={i.field}>{i.message}</li>)}</ul>
        {coin.uncertain.length > 0 && <button className="quiet" onClick={() => update({ ...coin, uncertain: [], status: validate(coin).length ? "Rückfrage offen" : "bestätigt" })}>Unsichere Angaben geprüft</button>}
      </div>}
      {form ? (
        <>
          <CoinForm value={form} asked={open.map((i) => i.field)} onChange={setForm} />
          <div className="actions"><button onClick={saveForm}>Änderungen speichern</button><button className="quiet" onClick={() => setForm(null)}>Abbrechen</button></div>
        </>
      ) : (
        <dl className="flip">
          {facts.map(([label, value]) => <div key={label} className="pair"><dt className="muted">{label}</dt><dd style={{ margin: 0 }}>{value || "unbekannt"}</dd></div>)}
        </dl>
      )}
      {!form && <button className="quiet" onClick={() => setForm(toForm(coin))}>Angaben bearbeiten</button>}
      <Values coin={coin} onChange={(values) => update({ ...coin, values })} onRefreshed={setCoin} />
      <Catalog coin={coin} onPick={({ catalogRef, catalogUrl, value, mintage }) =>
        update({ ...coin, catalogRef, catalogUrl, mintage: mintage ?? coin.mintage, values: value ? [...coin.values.filter((v) => v.id !== value.id), value] : coin.values })} />
      {message && <p className="notice" role="status">{message}</p>}
      <div className="actions">
        <button onClick={syncNotion} disabled={syncing}>In Notion speichern</button>
        <button className="quiet" onClick={remove}>{confirmDelete ? "Wirklich endgültig löschen" : "Münze löschen"}</button>
        <Link className="button quiet" href="/">Zur Sammlung</Link>
      </div>
    </>
  );
}

/** Jede Münze bekommt eigenen Zustand: offene Formulare und Löschbestätigungen wandern nicht mit. */
function CoinRoute() {
  const id = useSearchParams().get("id") ?? "";
  return <CoinView key={id} id={id} />;
}

export default function Page() {
  return <Suspense fallback={<p>Wird geladen …</p>}><CoinRoute /></Suspense>;
}
